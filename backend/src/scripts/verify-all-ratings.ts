export {};
async function main() {
  const collections = [
    'military-cash-candles',
    'soda-pop-candles-soda-candles-soda-cash-candles-soda-money-candles',
    'jewelry-candles',
  ];

  for (const col of collections) {
    console.log(`\n========================================`);
    console.log(`Testing Collection: ${col}`);
    const res = await fetch(`http://localhost:3100/api/products?collection=${col}&limit=3`);
    const json: any = await res.json();
    const prods = json?.data?.products || [];
    console.log(`Fetched ${prods.length} products for ${col}:`);
    for (const p of prods) {
      console.log(`  ★ ${p.rating} (${p.reviewCount} reviews) | $${p.price} | [${p.slug}] ${p.name}`);
    }

    if (prods[0]) {
      const p = prods[0];
      const revRes = await fetch(`http://localhost:3100/api/products/${p.slug}/reviews`);
      const revJson: any = await revRes.json();
      const reviews = revJson.data?.reviews || [];
      console.log(`  PDP Reviews Count: ${reviews.length}`);
      if (reviews[0]) {
        console.log(`  Sample Review:`);
        console.log(`    Author: ${reviews[0].author} (★ ${reviews[0].rating}) - ${reviews[0].date}`);
        console.log(`    Title: "${reviews[0].title}"`);
        console.log(`    Comment: "${reviews[0].comment.slice(0, 100)}..."`);
      }
    }
  }
}

main().catch(console.error);
