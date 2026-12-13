import { Suspense } from "react";

import PropertyCatalog from
  "@/components/properties/PropertyCatalog";

export default function PropertiesPage() {
  return (
    <Suspense fallback={
      <div className="owner-dashboard">
        <div className="catalog-skeleton" />
      </div>
    }>
      <PropertyCatalog />
    </Suspense>
  );
}