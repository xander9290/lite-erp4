-- Commit the enum value before the following migration uses it in predicates.
ALTER TYPE "inventory_location_type" ADD VALUE 'transit';
