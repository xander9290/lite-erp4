import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@/generated/prisma/client";
import { Fields, Model } from "./index";
import { compareDecimals, decimalFromStorage, decimalProjection, formatSignificant, normalizeDecimal, presentDecimal, significantDecimals } from "./decimal";
import { compileListDomain } from "./domain";
import { compileColumnFilter, filterValueError } from "../list/filters";
import { defineModule } from "../modules/define";
import { fieldFromMetadata } from "../modules/fields";
import { createRepository } from "../modules/repository";
import { generateModule } from "./generator/generate";
import { repositoryFiles } from "./generator/bind";
import { fieldColumn } from "./presentation";
import { cellValue as parseTransferCell, readTransferFile, writeTransferFile } from "../list/transfer-file";
import { formatListValue } from "../../components/ui/list/listFormat";

const shape = { precision: 24, scale: 6 };
test("decimal input preserves digits beyond Number precision, sign and fixed scale", () => {
  const decimal = Fields.Decimal({ ...shape, required: true, default: " 000.1 " });
  assert.equal(decimal.createDefault(), "0.100000");
  assert.equal(decimal.metadata.defaultValue, "0.100000");
  for (const [input, output] of [["9007199254740993.123456", "9007199254740993.123456"], ["-.1", "-0.100000"], ["-0.000000", "0.000000"], ["001.2300000", "1.230000"]]) {
    assert.equal(decimal.schema.parse(input), output);
    assert.equal(fieldFromMetadata(decimal.metadata).schema.parse(input), output);
  }
  for (const input of [1.1, "1e-6", "NaN", "Infinity", "1,000.1", "1.1234567", "1000000000000000000", null, "", {}, new Prisma.Decimal("1.1")]) assert.equal(decimal.schema.safeParse(input).success, false, String(input));
  assert.equal(Fields.Decimal(shape).schema.parse(" "), null);
  assert.equal(Fields.Decimal({ precision: 3, scale: 3 }).schema.parse(".999"), "0.999");
  assert.throws(() => normalizeDecimal("1", {precision:3,scale:3}));
});

test("decimal limits and defaults are checked with exact comparisons", () => {
  const field = Fields.Decimal({ ...shape, min: "9007199254740993.123455", max: "9007199254740993.123457" });
  assert.equal(field.schema.safeParse("9007199254740993.123456").success, true);
  for (const value of ["9007199254740993.123454", "9007199254740993.123458"]) assert.equal(field.schema.safeParse(value).success, false);
  assert.equal(compareDecimals("-0.1", "-.01"), -1);
  assert.equal(compareDecimals("1.00", "1"), 0);
  for (const options of [{precision:39,scale:6}, {precision:3,scale:4}, {...shape,min:"2",max:"1"}, {...shape,default:"1e-6"}]) assert.throws(() => Fields.Decimal(options));
  const factory = Fields.Decimal({...shape,default:()=>".1"});
  assert.equal(factory.createDefault(), "0.100000");
  assert.throws(() => Fields.Decimal({...shape,default:()=>"1.0000001"}).createDefault());
});

class Fixture extends Model {
  name = Fields.Text({required:true});
  amount = Fields.Decimal({...shape,required:true,default:"0.1",tracking:true,groupable:true});
  optional = Fields.Decimal(shape);
}
const fixtureModule = defineModule({id:"decimalfixture",name:"Decimal fixture",icon:"box",models:{record:Fixture}});
const entry = fixtureModule.models[0];
test("SQL, client and legacy binding generation preserve decimal shape and string values", () => {
  const generated = generateModule(fixtureModule.profile.module, {schema:'datasource db {\n provider = "postgresql"\n}\nmodel User {\n id String @id\n}\n',owners:{}});
  assert.match(generated["models.prisma"], /amount Decimal @default\("0.100000"\) @db.Decimal\(24, 6\)/);
  assert.match(generated["models.prisma"], /optional Decimal\? @db.Decimal\(24, 6\)/);
  assert.match(generated[`${entry.contract.name}.schema.ts`], /Fields.Decimal/);
  const binding = repositoryFiles(fixtureModule.profile.module)[`${entry.contract.name}.store.ts`];
  assert.doesNotMatch(binding, /Number\(.*amount|parseFloat/);
  assert.equal(fieldColumn("amount", entry.metadata.amount).type, "decimal");
});

test("repository returns JSON-safe exact strings on read, save, list and grouping", async () => {
  const exact = "9007199254740993.123456", updatedAt = new Date("2026-12-03T00:00:00.000Z");
  const row = {id:"x",updatedAt,name:"Exact",amount:new Prisma.Decimal(exact),optional:null};
  let data: unknown;
  const delegate = { findMany:async()=>[row],findUnique:async()=>row,create:async(args:{data:unknown})=>{data=args.data;return row;},groupBy:async()=>[{amount:new Prisma.Decimal(exact),_count:{_all:1}}] };
  const tx = {[entry.delegate]:delegate} as unknown as Prisma.TransactionClient;
  const repository = createRepository(entry,fixtureModule.profile.module);
  const read = await repository.read(tx,"x");
  assert.equal(read?.amount,exact);
  assert.equal(JSON.parse(JSON.stringify(read)).amount,exact);
  assert.equal((await repository.create(tx,{name:"Exact",amount:exact,optional:null} as never,"actor")).amount,exact);
  assert.equal((data as {amount:string}).amount,exact);
  assert.equal((await repository.list(tx,{where:{},sort:"amount",direction:"asc",skip:0,take:10}))[0].amount,exact);
  assert.deepEqual(await repository.groups!(tx,{where:{},field:"amount",skip:0,take:10}),[{value:exact,count:1}]);
  assert.equal((await repository.lookup!(tx,{where:{},fields:["id","amount"],skip:0,take:10}))[0].amount,exact);
  assert.equal(decimalFromStorage(new Prisma.Decimal("0.000001"),shape),"0.000001");
  assert.throws(()=>decimalFromStorage(new Prisma.Decimal("0.0000001"),shape));
});

test("decimal display projections and list presentation retain every digit", () => {
  const exact = "9007199254740993.123456";
  const row = { product: { amount: new Prisma.Decimal(exact) } };
  assert.equal(decimalProjection(row,{"product.amount":shape}).product.amount,exact);
  assert.deepEqual(decimalProjection({product:null},{"product.amount":shape}),{product:null});
  assert.equal(formatListValue(exact,{field:"amount",label:"Amount",type:"decimal"}),exact);
  assert.deepEqual(["16.100000","16.123400","18"].map(value => formatListValue(value,{field:"amount",label:"Amount",type:"decimal"})),["16.10","16.1234","18"]);
  assert.equal(formatListValue(exact,{field:"amount",label:"Amount",type:"decimal",format:"currency",decimals:2}),"$9,007,199,254,740,993.12");
});

test("decimal CSV/XLSX transfer roundtrips negatives and large values as text, with formula protection", async () => {
  const exact = "-9007199254740993.123456";
  for (const format of ["csv","xlsx"] as const) {
    const file = await writeTransferFile(format,["amount","name"],[{amount:exact,name:"=1+1"}],"decimal",new Map([["amount","decimal"]]));
    const rows = await readTransferFile(file.name,Buffer.from(file.base64,"base64"));
    assert.equal(parseTransferCell(rows[1][0],"decimal"),exact);
    if (format === "csv") assert.equal(rows[1][1],"'=1+1");
  }
});

test("decimal domains, filters and transfer cells never coerce to floating point", () => {
  const exact = "9007199254740993.123456";
  assert.deepEqual(compileListDomain(entry.metadata,[{field:"amount",operator:"gt",value:exact}]),{AND:[{amount:{gt:exact}}]});
  assert.throws(()=>compileListDomain(entry.metadata,[{field:"amount",operator:"eq",value:1.1}]));
  assert.deepEqual(compileColumnFilter("decimal",{field:"amount",operator:"gte",value:exact}),{amount:{gte:exact}});
  assert.equal(filterValueError("decimal",{field:"amount",operator:"between",value:"9007199254740993.123457",to:exact}),"El mínimo no puede ser mayor que el máximo.");
  assert.ok(filterValueError("decimal",{field:"amount",operator:"eq",value:"1e-6"}));
  assert.equal(parseTransferCell("-0.000001","decimal"),"-0.000001");
  assert.throws(()=>parseTransferCell(0.1,"decimal"));
  assert.throws(()=>parseTransferCell("=1+1","decimal"));
});

test("editable text drops filler zeros and only rounds when asked", () => {
  for (const [value, decimals, expected] of [
    ["18.000000", 0, "18"], ["1.500000", 3, "1.500"], ["16.100000", 2, "16.10"], ["16.123400", 2, "16.1234"],
    ["1234567.000000", 2, "1234567.00"], ["-0.500000", 0, "-0.5"], ["9007199254740993.123456", 2, "9007199254740993.123456"],
    ["", 2, ""], ["12.", 2, "12."], ["abc", 2, "abc"],
  ] as const) assert.equal(presentDecimal(value, decimals), expected, value);
  assert.equal(presentDecimal("3.333333333333", 2, true), "3.33");
  assert.equal(formatSignificant("1234.500000"), "1,234.5");
  assert.deepEqual(["1", "1.000000", "0.001000", "0.25"].map(significantDecimals), [0, 0, 3, 2]);
});
