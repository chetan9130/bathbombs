export {};
async function main() {
  const handles = [
    'bombshell-jewelry-wine-candle',
    'send-a-smile-giant-cash-wax-melt-worlds-largest-smiley-face-cash-wax-melt',
    'worlds-largest-giant-halloween-pumpkin-cash-wax-melt',
    'blueberry-muffin-jewelry-wine-candle',
  ];

  console.log('Testing live API http://localhost:3100/api/products/:id ...');
  for (const h of handles) {
    const res = await fetch(`http://localhost:3100/api/products/${h}`);
    const json: any = await res.json();
    const p = json?.data?.product || json?.data;
    if (p) {
      console.log(`✓ [${p.slug}] ${p.name}`);
      console.log(`   Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews)`);
    } else {
      console.log(`❌ Failed to fetch ${h}:`, json);
    }
  }

  console.log('\nTesting live API http://localhost:3100/api/products?category=Jewelry+Candles&limit=4 ...');
  const catRes = await fetch('http://localhost:3100/api/products?category=Jewelry+Candles&limit=4');
  const catJson: any = await catRes.json();
  const prods = catJson?.data?.products || [];
  for (const p of prods) {
    console.log(`✓ [Grid Product] ${p.name} -> Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews)`);
  }
}

main().catch(console.error);
