import ModelFormTargets from "@/components/modules/ModelFormTargets";
import { Inserter } from "@/components/ui/form/insertions/Insertions";
import { SalesSalepriceForm } from "@/generated/orm/forms/sales/SalesSaleprice.form";
import ProductPriceList from "./ProductPriceList";

/** Ventas adds its prices to the page «Venta» of the product; Productos does not know about them. */
export default function ProductPrices() {
  return (
    <Inserter target="page:productInfo/sale" position="inside">
      <ModelFormTargets forms={[SalesSalepriceForm]}>
        <ProductPriceList />
      </ModelFormTargets>
    </Inserter>
  );
}
