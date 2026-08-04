-- Enforces the negative-stock invariant as a real DB constraint, not application logic.
-- negative_stock_policy models product/category/location levels, but stored_item has no
-- category column (no Category entity exists anywhere in this schema to join against), so
-- only product and location are enforceable here. Category is treated as permanently
-- "allowing" (it can never be configured to disallow), which keeps it a true no-op rather
-- than making the permissive-OR condition unreachable. Negative stock on a row is blocked
-- only when BOTH the product-level and location-level policies exist and explicitly
-- disallow it; any missing policy, or any policy with "disallowNegative" = false, permits it.
CREATE OR REPLACE FUNCTION check_negative_stock() RETURNS trigger AS $$
DECLARE
  product_disallows boolean;
  location_disallows boolean;
BEGIN
  IF NEW.qty >= 0 THEN
    RETURN NEW;
  END IF;

  SELECT "disallowNegative" INTO product_disallows
  FROM negative_stock_policy
  WHERE "tenantId" = NEW."tenantId" AND level = 'product' AND "refId" = NEW."productId";

  SELECT "disallowNegative" INTO location_disallows
  FROM negative_stock_policy
  WHERE "tenantId" = NEW."tenantId" AND level = 'location' AND "refId" = NEW."locationId"::text;

  IF COALESCE(product_disallows, false) AND COALESCE(location_disallows, false) THEN
    RAISE EXCEPTION 'Negative stock is not permitted for product % at location %', NEW."productId", NEW."locationId"
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS stored_item_no_negative_stock ON "stored_item";
CREATE TRIGGER stored_item_no_negative_stock
  BEFORE INSERT OR UPDATE ON "stored_item"
  FOR EACH ROW
  EXECUTE FUNCTION check_negative_stock();
