import MasterDetailClient from './MasterDetailClient';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function MasterDetailPage({ params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  if (isNaN(id)) return <div>Invalid ID</div>;
  return <MasterDetailClient id={id} />;
}
