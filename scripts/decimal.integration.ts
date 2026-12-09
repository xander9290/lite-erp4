import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import type { PrismaClient as ProjectClient } from "../src/generated/prisma/client";
import { Fields, Model, defineModel } from "../src/lib/orm";
import { defineModule } from "../src/lib/modules/define";
import { createRepository } from "../src/lib/modules/repository";
import { repositoryFiles } from "../src/lib/orm/generator/bind";
import { generateModule } from "../src/lib/orm/generator/generate";
import { createModelService } from "../src/lib/orm/service";

// Disposable Prisma client + schema. No ERP models or tables are changed.
const project = process.cwd(), variables = parse(await readFile(".env.local"));
const connection = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connection, "Configura la base de desarrollo.");
const schema = `decimal_test_${randomBytes(8).toString("hex")}`;
const root = await mkdtemp(join(tmpdir(), "lite-erp-decimal-"));
const database = new Client({connectionString:connection});
const url = new URL(connection); url.searchParams.set("schema", schema);
const config = join(root, "prisma.config.ts");
let client: ProjectClient | undefined, created = false;
function command(args: string[]): string {
  const result = spawnSync(process.execPath, [join(project,"node_modules/prisma/build/index.js"), ...args, "--config", config], {cwd:root,env:{...process.env,DATABASE_URL:url.toString()},encoding:"utf8",timeout:90000});
  const output = `${result.stdout}\n${result.stderr}`.replaceAll(url.toString(),"[test database]").replaceAll(connection!,"[database]");
  if (result.error) throw new Error(`Prisma: ${result.error.message}`);
  assert.equal(result.status,0,output);
  return result.stdout;
}
class Fixture extends Model {
  name = Fields.Text({required:true});
  amount = Fields.Decimal({precision:24,scale:6,required:true,default:"0",tracking:true,groupable:true});
  optional = Fields.Decimal({precision:24,scale:6});
  afterSave(record: Record<string,unknown>) { if (record.name === "rollback") throw new Error("Fixture rollback"); }
}
const fixtureModule = defineModule({id:"decimaltest",name:"Decimal test",icon:"box",models:{record:Fixture}});
const entry = fixtureModule.models[0];
try {
  await symlink(join(project,"node_modules"),join(root,"node_modules"),"dir");
  await writeFile(join(root,"package.json"),'{"type":"module"}');
  const paths = (await readdir("prisma/models")).filter(name=>name.endsWith(".prisma"));
  const base = (await Promise.all(paths.map(name=>readFile(join("prisma/models",name),"utf8")))).join("\n");
  const files = generateModule(fixtureModule.profile.module,{schema:base,owners:{}});
  await writeFile(join(root,"schema.prisma"),`generator client {\n provider = "prisma-client"\n output = "./client"\n}\n${files["schema.preview.prisma"]}`);
  await writeFile(config,'import {defineConfig} from "prisma/config"; export default defineConfig({schema:"schema.prisma",datasource:{url:process.env.DATABASE_URL!}});');
  command(["generate"]);
  await writeFile(join(root,"fixture.schema.ts"), files[`${entry.contract.name}.schema.ts`]);
  const binding = repositoryFiles(fixtureModule.profile.module)[`${entry.contract.name}.store.ts`]
    .replaceAll(`"@/generated/orm/apps/${fixtureModule.id}/${entry.contract.name}.schema"`, '"./fixture.schema"');
  await writeFile(join(root,"fixture.store.ts"), binding);
  const sql = command(["migrate","diff","--from-empty","--to-schema",join(root,"schema.prisma"),"--script"]).replace(/^CREATE SCHEMA IF NOT EXISTS "public";\s*/m,"").replace(`CREATE SCHEMA IF NOT EXISTS "${schema}";`, "");
  assert.doesNotMatch(sql,/\bCREATE SCHEMA\b|"public"\./i);
  await database.connect(); await database.query(`CREATE SCHEMA "${schema}"`); created=true;
  await database.query(`SET search_path TO "${schema}"`); await database.query(sql);
  const generated = await import(pathToFileURL(join(root,"client/client.ts")).href);
  client = new generated.PrismaClient({adapter:new PrismaPg({connectionString:connection},{schema})}) as ProjectClient;
  const user = await client.user.create({data:{login:"decimal_fixture",password:"fixture-only",name:"Decimal fixture",isAdmin:true}});
  const actor = {id:user.id,sessionVersion:0};
  const repository = createRepository<{name:string;amount:string;optional:string|null}>(entry,fixtureModule.profile.module);
  const contract = defineModel(Fixture, {name:entry.contract.name,table:entry.contract.table});
  const service = createModelService(contract,repository,{list:entry.list});
  const exact = "9007199254740993.123456";
  const saved = await service.save(client,actor,{name:"Exact",amount:exact,optional:null});
  assert.ok(saved.ok,JSON.stringify(saved)); assert.equal(saved.values["amount"],exact);
  const legacy = (await import(pathToFileURL(join(root,"fixture.store.ts")).href))[`${entry.contract.name}Repository`];
  assert.equal((await legacy.read(client,saved.values.id)).amount,exact);
  assert.equal((await legacy.groups(client,{where:{},field:"amount",skip:0,take:10}))[0].value,exact);
  const read = await service.read(client,actor,saved.values.id); assert.ok(read.ok,JSON.stringify(read)); assert.equal(read.values["amount"],exact);
  const state = {query:"",page:1,pageSize:10,sort:"amount",direction:"asc" as const,filters:[]};
  const list = await service.list(client,actor,{...state,filters:[{field:"amount",operator:"gt",value:"9007199254740993.123455"}]});
  assert.ok(list.ok,JSON.stringify(list)); assert.equal(list.data.rows[0].amount,exact);
  const groups = await service.list(client,actor,{...state,groupBy:["amount"],groupPath:[]});
  assert.ok(groups.ok,JSON.stringify(groups)); assert.equal(groups.data.groups?.[0].value,exact);
  for (const amount of [0.1,"0.0000001","1e-6","1000000000000000000"]) {
    const rejected = await service.save(client,actor,{name:"Invalid",amount,optional:null});
    assert.equal(rejected.ok,false,JSON.stringify({amount,rejected}));
  }
  const updated = await service.save(client,actor,{...saved.values,amount:"0.000001"});
  assert.ok(updated.ok,JSON.stringify(updated)); assert.equal(updated.values["amount"],"0.000001");
  const history = await client.recordActivity.findMany({where:{recordId:saved.values.id},orderBy:{createdAt:"asc"}});
  assert.match(JSON.stringify(history),/9007199254740993\.123456/); assert.match(JSON.stringify(history),/0\.000001/);
  const rolledBack = await service.save(client,actor,{...updated.values,name:"rollback",amount:"2"}); assert.equal(rolledBack.ok,false);
  const after = await service.read(client,actor,saved.values.id); assert.ok(after.ok); assert.equal(after.values["amount"],"0.000001");
  const type = await database.query("SELECT numeric_precision, numeric_scale FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 AND column_name='amount'",[schema,entry.contract.table]);
  assert.deepEqual(type.rows,[{numeric_precision:24,numeric_scale:6}]);
  console.log("✓ Decimal: NUMERIC(24,6), guardado/lectura exactos, filtros, grupos, historial, rechazos y rollback en esquema temporal.");
} finally {
  await client?.$disconnect();
  if (created) await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  await database.end(); await rm(root,{recursive:true,force:true});
}
