'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getCategories, getServices, Category, Service } from '@/lib/api';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';

function ServicesContent() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get('category');
  const query = searchParams.get('q');

  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [activeCategory, setActiveCategory] = useState(categoryId ? parseInt(categoryId) : 0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCategories().then((res: any) => {
      if (res.code === 0) setCategories(res.data || []);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    getServices(activeCategory || undefined).then((res: any) => {
      if (res.code === 0) {
        let list = res.data || [];
        if (query) {
          list = list.filter((s: Service) => s.name.includes(query) || (s.desc && s.desc.includes(query)));
        }
        setServices(list);
      }
      setLoading(false);
    });
  }, [activeCategory, query]);

  return (
    <>
      <SeoHead 
        title={activeCategory ? '服务列表' : '全部维修服务'} 
        description="浏览王师傅维修平台全部上门维修服务项目，水电、管道、卫浴、门窗、墙面等9大品类。" 
      />
      <div className="px-4 py-6 max-w-7xl mx-auto">
        <h2 className="text-lg md:text-xl font-bold text-text-primary mb-4">{activeCategory ? '服务列表' : '全部维修服务'}</h2>
        
        <div className="flex gap-2 overflow-x-auto md:overflow-visible pb-3 md:pb-0 mb-4 scrollbar-none flex-wrap">
          <button
            onClick={() => setActiveCategory(0)}
            className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all ${activeCategory === 0 ? 'bg-primary text-white' : 'bg-white text-text-muted border border-border hover:bg-bg'}`}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all ${activeCategory === cat.id ? 'bg-primary text-white' : 'bg-white text-text-muted border border-border hover:bg-bg'}`}
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>

        {query && <p className="text-sm text-text-muted mb-3">搜索结果：「{query}」</p>}
        
        {loading ? <Loading /> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {services.map((service) => (
              <Link
                key={service.id}
                href={`/booking/?service=${service.id}`}
                className="card hover:shadow-md hover:-translate-y-0.5 transition-all p-4 md:p-5"
              >
                <h3 className="font-medium text-sm md:text-base">{service.name}</h3>
                {service.desc && <p className="text-xs md:text-sm text-text-muted mt-1 md:mt-2 line-clamp-2">{service.desc}</p>}
                <div className="flex items-center justify-between mt-3 md:mt-4">
                  <span className="text-primary font-bold text-sm md:text-base">¥{service.base_price}<span className="text-xs md:text-sm text-text-tertiary font-normal">/{service.price_unit}</span></span>
                  <span className="text-xs md:text-sm text-primary font-medium">立即预约 →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
        
        {!loading && services.length === 0 && (
          <div className="text-center py-12 text-text-muted">暂无服务数据</div>
        )}
      </div>
    </>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ServicesContent />
    </Suspense>
  );
}
