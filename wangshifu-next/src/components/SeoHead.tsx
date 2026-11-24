import Head from 'next/head';
import { SEO_CONFIG, SeoProps } from '@/lib/seo';

export default function SeoHead({
  title,
  description,
  keywords,
  canonical,
  noIndex = false,
}: SeoProps) {
  const pageTitle = title
    ? `${title} | ${SEO_CONFIG.siteName}`
    : SEO_CONFIG.defaultTitle;
  const pageDesc = description || SEO_CONFIG.description;
  const pageKeywords = keywords || SEO_CONFIG.keywords;
  const pageCanonical = canonical || SEO_CONFIG.canonical;

  return (
    <Head>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDesc} />
      <meta name="keywords" content={pageKeywords} />
      <meta name="author" content={SEO_CONFIG.author} />
      <meta name="geo.region" content={SEO_CONFIG.geoRegion} />
      <meta name="geo.placename" content={SEO_CONFIG.geoPlacename} />
      <meta name="geo.position" content={SEO_CONFIG.geoPosition} />
      <meta name="ICBM" content={SEO_CONFIG.icbm} />
      <meta name="robots" content={noIndex ? 'noindex,nofollow' : 'index,follow'} />

      {/* Open Graph */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDesc} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={pageCanonical} />
      <meta property="og:site_name" content={SEO_CONFIG.siteName} />
      <meta property="og:locale" content="zh_CN" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDesc} />

      {/* Canonical */}
      <link rel="canonical" href={pageCanonical} />

      {/* 结构化数据：本地服务商家，供搜索引擎生成富结果 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            '@id': pageCanonical,
            name: SEO_CONFIG.siteName,
            description: pageDesc,
            url: pageCanonical,
            telephone: SEO_CONFIG.phone || undefined,
            areaServed: SEO_CONFIG.geoPlacename || undefined,
            address: {
              '@type': 'PostalAddress',
              addressLocality: '西安市',
              addressRegion: '陕西省',
              addressCountry: 'CN',
            },
            openingHours: SEO_CONFIG.openingHours || undefined,
            priceRange: '¥50-¥500',
            makesOffer: (SEO_CONFIG.services || []).map((s: string) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: s },
            })),
          }),
        }}
      />

      {/* Mobile */}
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      <meta name="theme-color" content="#F05A28" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    </Head>
  );
}
