import assert from "node:assert/strict";
import test from "node:test";
import { Fields } from "../orm/fields";
import { Model } from "../orm/model";
import { fieldFromMetadata } from "./fields";
import { fieldExpression } from "../orm/generator/generate";
import { defineModule } from "./define";
import { candidateDomains, validateModuleDomains, relationDomains } from "./relation-domains";

test("candidateDomain is serializable, mirrored/generated, and separate from relation validity", () => {
  const field = Fields.Many2one("CandidatesUnit", { candidateDomain: d => d.eq("active", true) });
  assert.equal(field.metadata.kind, "many2one");
  if (field.metadata.kind !== "many2one") return;
  assert.equal(field.metadata.domain, undefined);
  assert.deepEqual(field.metadata.candidateDomain, { field: "active", operator: "eq", value: true });
  assert.deepEqual(fieldFromMetadata(field.metadata).metadata, field.metadata);
  assert.match(fieldExpression(field.metadata), /"candidateDomain": \(\) =>/);
  for (const candidateDomain of [((d) => d.eq("id", d.record.id)), ((d) => d.eq("active", d.draft("active")))] satisfies NonNullable<Parameters<typeof Fields.Many2one>[1]>["candidateDomain"][]) {
    assert.throws(() => Fields.Many2one("CandidatesUnit", { candidateDomain }), /borrador ni al registro/);
  }
  class Unit extends Model { active = Fields.Boolean(); }
  class Item extends Model { unitId = field; }
  const definition = defineModule({ id: "candidates", name: "Candidates", icon: "boxes", models: { unit: Unit, item: Item } });
  assert.doesNotThrow(() => validateModuleDomains([definition]));
  assert.deepEqual(relationDomains(definition.models[1]), [], "candidate filtering never becomes a save constraint");
  class Invalid extends Model { unitId = Fields.Many2one("CandidatesUnit", { candidateDomain: d => d.eq("unknown", true) }); }
  assert.throws(() => validateModuleDomains([defineModule({ id: "candidates", name: "Candidates", icon: "boxes", models: { unit: Unit, item: Invalid } })]), /Dominio de lista inválido/);
});

test("Many2many candidateDomain limits candidates without becoming a save constraint", () => {
  const field = Fields.Many2many("CandidatesTag", { candidateDomain: d => d.eq("active", true) });
  assert.deepEqual(field.many2many.candidateDomain, { field: "active", operator: "eq", value: true });
  assert.throws(() => Fields.Many2many("CandidatesTag", { candidateDomain: d => d.eq("active", d.draft("active")) }), /borrador ni al registro/);
  assert.throws(() => Fields.Many2many("CandidatesTag", { create: true, candidateDomain: d => d.eq("active", true) }), /no se combina/);
  class Tag extends Model { active = Fields.Boolean(); }
  class Item extends Model { name = Fields.Text(); tagIds = field; }
  const definition = defineModule({ id: "candidates", name: "Candidates", icon: "boxes", models: { tag: Tag, item: Item } });
  assert.doesNotThrow(() => validateModuleDomains([definition]));
  assert.deepEqual(relationDomains(definition.models[1]), []);
  assert.deepEqual(candidateDomains(definition.models[1]).map(candidate => candidate.field), ["tagIds"]);
  class Invalid extends Model { name = Fields.Text(); tagIds = Fields.Many2many("CandidatesTag", { candidateDomain: d => d.eq("unknown", true) }); }
  assert.throws(() => validateModuleDomains([defineModule({ id: "candidates", name: "Candidates", icon: "boxes", models: { tag: Tag, item: Invalid } })]), /Dominio de lista inválido/);
});
