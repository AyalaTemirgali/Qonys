import PropertyDetails from
  "@/components/properties/PropertyDetails";

interface Props {
  params: Promise<{
    locale: string;
    id: string;
  }>;
}

export default async function PropertyPage({
  params,
}: Props) {
  const { id } = await params;

  return <PropertyDetails id={id} />;
}