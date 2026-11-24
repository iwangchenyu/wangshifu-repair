import ReviewClient from './ReviewClient';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function ReviewPage({ params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  if (isNaN(id)) return <div>Invalid ID</div>;
  return <ReviewClient orderId={id} />;
}
