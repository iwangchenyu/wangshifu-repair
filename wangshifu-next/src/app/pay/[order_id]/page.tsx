import PayPageClient from './PayPageClient';

export function generateStaticParams() {
  return [{ order_id: 'placeholder' }];
}

export default function PayPage({ params }: { params: { order_id: string } }) {
  return <PayPageClient orderId={parseInt(params.order_id)} />;
}
