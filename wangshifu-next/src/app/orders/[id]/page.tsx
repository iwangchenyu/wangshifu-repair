import OrderDetailClient from './OrderDetailClient';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  if (isNaN(id)) return <div>Invalid ID</div>;
  return <OrderDetailClient id={id} />;
}
