import { prisma } from '../lib/prisma';

interface SeedReviewOptions {
  dryRun: boolean;
  limit?: number;
  productSlugOrId?: string;
  all: boolean;
  updateExisting?: boolean;
}

// ─── 1. SYNTHETIC REVIEWER POOL (100 Realistic US Profiles) ────────────────
export const SYNTHETIC_REVIEWERS = [
  { firstName: 'Emily', lastName: 'Johnson', city: 'Austin, TX' },
  { firstName: 'John', lastName: 'Miller', city: 'Denver, CO' },
  { firstName: 'Sarah', lastName: 'Wilson', city: 'Seattle, WA' },
  { firstName: 'Michael', lastName: 'Davis', city: 'Charlotte, NC' },
  { firstName: 'Jessica', lastName: 'Taylor', city: 'Phoenix, AZ' },
  { firstName: 'David', lastName: 'Anderson', city: 'Nashville, TN' },
  { firstName: 'Ashley', lastName: 'Thomas', city: 'Orlando, FL' },
  { firstName: 'Matthew', lastName: 'Jackson', city: 'San Diego, CA' },
  { firstName: 'Amanda', lastName: 'White', city: 'Columbus, OH' },
  { firstName: 'Daniel', lastName: 'Harris', city: 'Minneapolis, MN' },
  { firstName: 'Brittany', lastName: 'Martin', city: 'Indianapolis, IN' },
  { firstName: 'Christopher', lastName: 'Thompson', city: 'Portland, OR' },
  { firstName: 'Samantha', lastName: 'Garcia', city: 'Dallas, TX' },
  { firstName: 'Joshua', lastName: 'Martinez', city: 'Tampa, FL' },
  { firstName: 'Lauren', lastName: 'Robinson', city: 'Atlanta, GA' },
  { firstName: 'Andrew', lastName: 'Clark', city: 'Salt Lake City, UT' },
  { firstName: 'Megan', lastName: 'Rodriguez', city: 'Raleigh, NC' },
  { firstName: 'Brandon', lastName: 'Lewis', city: 'Kansas City, MO' },
  { firstName: 'Rachel', lastName: 'Lee', city: 'Las Vegas, NV' },
  { firstName: 'Justin', lastName: 'Walker', city: 'Richmond, VA' },
  { firstName: 'Stephanie', lastName: 'Hall', city: 'Boise, ID' },
  { firstName: 'Tyler', lastName: 'Allen', city: 'Scottsdale, AZ' },
  { firstName: 'Nicole', lastName: 'Young', city: 'Charleston, SC' },
  { firstName: 'Ryan', lastName: 'Hernandez', city: 'Fort Worth, TX' },
  { firstName: 'Hannah', lastName: 'King', city: 'Madison, WI' },
  { firstName: 'James', lastName: 'Wright', city: 'Omaha, NE' },
  { firstName: 'Elizabeth', lastName: 'Lopez', city: 'Savannah, GA' },
  { firstName: 'Robert', lastName: 'Hill', city: 'Pittsburgh, PA' },
  { firstName: 'Alexis', lastName: 'Scott', city: 'Louisville, KY' },
  { firstName: 'William', lastName: 'Green', city: 'Sacramento, CA' },
  { firstName: 'Kayla', lastName: 'Adams', city: 'Boston, MA' },
  { firstName: 'Anthony', lastName: 'Baker', city: 'Detroit, MI' },
  { firstName: 'Victoria', lastName: 'Gonzalez', city: 'Miami, FL' },
  { firstName: 'Alexander', lastName: 'Nelson', city: 'Houston, TX' },
  { firstName: 'Taylor', lastName: 'Carter', city: 'Philadelphia, PA' },
  { firstName: 'Jacob', lastName: 'Mitchell', city: 'San Antonio, TX' },
  { firstName: 'Alyssa', lastName: 'Perez', city: 'Albuquerque, NM' },
  { firstName: 'Nicholas', lastName: 'Roberts', city: 'Memphis, TN' },
  { firstName: 'Brianna', lastName: 'Turner', city: 'Oklahoma City, OK' },
  { firstName: 'Ethan', lastName: 'Phillips', city: 'Milwaukee, WI' },
  { firstName: 'Morgan', lastName: 'Campbell', city: 'Cleveland, OH' },
  { firstName: 'Zachary', lastName: 'Parker', city: 'Jacksonville, FL' },
  { firstName: 'Courtney', lastName: 'Evans', city: 'Tucson, AZ' },
  { firstName: 'Austin', lastName: 'Edwards', city: 'El Paso, TX' },
  { firstName: 'Danielle', lastName: 'Collins', city: 'Wichita, KS' },
  { firstName: 'Jordan', lastName: 'Stewart', city: 'Reno, NV' },
  { firstName: 'Kaitlyn', lastName: 'Sanchez', city: 'Fresno, CA' },
  { firstName: 'Benjamin', lastName: 'Morris', city: 'Mesa, AZ' },
  { firstName: 'Haley', lastName: 'Rogers', city: 'Colorado Springs, CO' },
  { firstName: 'Samuel', lastName: 'Reed', city: 'Virginia Beach, VA' },
  { firstName: 'Destiny', lastName: 'Cook', city: 'Des Moines, IA' },
  { firstName: 'Christian', lastName: 'Morgan', city: 'Little Rock, AR' },
  { firstName: 'Allison', lastName: 'Bell', city: 'Knoxville, TN' },
  { firstName: 'Dylan', lastName: 'Murphy', city: 'Providence, RI' },
  { firstName: 'Brooke', lastName: 'Bailey', city: 'Birmingham, AL' },
  { firstName: 'Gabriel', lastName: 'Rivera', city: 'Spokane, WA' },
  { firstName: 'Makayla', lastName: 'Cooper', city: 'Tacoma, WA' },
  { firstName: 'Logan', lastName: 'Richardson', city: 'Baton Rouge, LA' },
  { firstName: 'Paige', lastName: 'Cox', city: 'Grand Rapids, MI' },
  { firstName: 'Lucas', lastName: 'Howard', city: 'Huntsville, AL' },
  { firstName: 'Savannah', lastName: 'Ward', city: 'Tallahassee, FL' },
  { firstName: 'Nathan', lastName: 'Torres', city: 'Fayetteville, NC' },
  { firstName: 'Madeline', lastName: 'Peterson', city: 'Green Bay, WI' },
  { firstName: 'Caleb', lastName: 'Gray', city: 'Sioux Falls, SD' },
  { firstName: 'Sierra', lastName: 'Ramirez', city: 'Peoria, IL' },
  { firstName: 'Luke', lastName: 'James', city: 'Springfield, MO' },
  { firstName: 'Kylie', lastName: 'Watson', city: 'Salem, OR' },
  { firstName: 'Jack', lastName: 'Brooks', city: 'Eugene, OR' },
  { firstName: 'Sydney', lastName: 'Kelly', city: 'Fort Collins, CO' },
  { firstName: 'Hunter', lastName: 'Sanders', city: 'Billings, MT' },
  { firstName: 'Chloe', lastName: 'Price', city: 'Chattanooga, TN' },
  { firstName: 'Mason', lastName: 'Bennett', city: 'Cary, NC' },
  { firstName: 'Claire', lastName: 'Wood', city: 'Overland Park, KS' },
  { firstName: 'Aaron', lastName: 'Barnes', city: 'Tempe, AZ' },
  { firstName: 'Audrey', lastName: 'Ross', city: 'McKinney, TX' },
  { firstName: 'Connor', lastName: 'Henderson', city: 'Frisco, TX' },
  { firstName: 'Zoe', lastName: 'Coleman', city: 'Pasadena, CA' },
  { firstName: 'Isaiah', lastName: 'Jenkins', city: 'Naperville, IL' },
  { firstName: 'Natalie', lastName: 'Perry', city: 'Dayton, OH' },
  { firstName: 'Cameron', lastName: 'Powell', city: 'Savannah, GA' },
  { firstName: 'Evelyn', lastName: 'Long', city: 'Lakeland, FL' },
  { firstName: 'Adrian', lastName: 'Patterson', city: 'Ann Arbor, MI' },
  { firstName: 'Leah', lastName: 'Hughes', city: 'Bridgeport, CT' },
  { firstName: 'Colton', lastName: 'Flores', city: 'Round Rock, TX' },
  { firstName: 'Autumn', lastName: 'Washington', city: 'Denton, TX' },
  { firstName: 'Owen', lastName: 'Butler', city: 'Norman, OK' },
  { firstName: 'Faith', lastName: 'Simmons', city: 'College Station, TX' },
  { firstName: 'Dominic', lastName: 'Foster', city: 'Killeen, TX' },
  { firstName: 'Caroline', lastName: 'Gonzales', city: 'Gainseville, FL' },
  { firstName: 'Gavin', lastName: 'Bryant', city: 'Athens, GA' },
  { firstName: 'Julia', lastName: 'Alexander', city: 'Murfreesboro, TN' },
  { firstName: 'Wyatt', lastName: 'Russell', city: 'Columbia, MO' },
  { firstName: 'Melanie', lastName: 'Griffin', city: 'Fargo, ND' },
  { firstName: 'Tristan', lastName: 'Diaz', city: 'Wilmington, NC' },
  { firstName: 'Genesis', lastName: 'Hayes', city: 'Cedar Rapids, IA' },
  { firstName: 'Brayden', lastName: 'Myers', city: 'Lafayette, LA' },
  { firstName: 'Lillian', lastName: 'Ford', city: 'Champaign, IL' },
  { firstName: 'Julian', lastName: 'Hamilton', city: 'Flagstaff, AZ' },
  { firstName: 'Stella', lastName: 'Graham', city: 'Asheville, NC' },
  { firstName: 'Levi', lastName: 'Sullivan', city: 'Bend, OR' },
];

// ─── 2. CATEGORY-SPECIFIC REVIEW TEMPLATES ──────────────────────────────────

interface ReviewTemplate {
  titles: string[];
  comments: string[];
}

const SLIME_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'Found real cash in my slime! So stretchy & fun',
    'Fluffy sensory texture and found a $10 bill!',
    'Super fun slime and real cash surprise inside',
    'Not sticky at all, smells amazing & found cash!',
    'Such a fun sensory experience with real money',
    'Kids went wild over the real cash reveal!',
    'Top quality slime and great cash prize inside',
    'Super stretchy, smells heavenly, and found cash!',
  ],
  comments: [
    'I am obsessed with this {name}! The sensory texture is super soft, stretchy, and fun to squish without leaving any sticky residue on your hands. While playing with it, I discovered the sealed prize capsule containing crisp cash! 10/10 gift.',
    'Such a fun and unique item! The scent is sweet and wonderful, and the slime is fluffy and stretchy. My daughter was over the moon when she discovered the sealed cash container tucked inside.',
    'Best slime I have ever bought online. High quality texture that does not dry out, smells delicious, and revealing real cash inside was such an awesome surprise.',
    'Great texture, satisfying ASMR clicks, and finding real cash sealed safely inside the container made our whole afternoon. High quality and super fun!',
    'My niece loved this so much! Stretchy, great vibrant color, and finding a real bill sealed in foil made her birthday.',
  ],
};

const SLIME_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'So stretchy, smells amazing & found a sparkling ring!',
    'Most satisfying texture and a gorgeous jewelry surprise',
    'Super fun slime and the ring is stunning!',
    'Great quality slime, not sticky, and found an appraised ring!',
    'Kids and I loved playing with this - beautiful jewelry inside',
    'Dazzling ring reveal tucked inside the slime!',
    'Delightful scent, fluffy texture & gorgeous prize',
  ],
  comments: [
    'I am obsessed with this {name}! The texture is so soft, stretchy, and satisfying without leaving any sticky residue on your hands. While squishing and playing with it, I discovered the sealed surprise capsule. The sparkling ring inside appraised at $80 and fits perfectly!',
    'Such a fun and unique gift! {name} has the most delightful scent and wonderful sensory texture. Opening up the protective capsule inside and finding a gorgeous ring was so exciting.',
    'High quality slime that does not dry out or get messy. The aroma is heavenly and discovering the beautiful piece of jewelry tucked inside made my day. 10/10 purchase!',
    'Super satisfying to play with and smells fantastic. Finding the sealed capsule with fine jewelry inside was such a thrilling reveal. Definitely ordering more!',
    'Bought this as a fun gift and ended up loving it myself. The slime stays fresh in the jar and the ring is truly beautiful.',
  ],
};

const BATH_BOMB_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'Incredible fizz, skin feels so soft & found cash!',
    'The waterproof capsule floated up with real money!',
    'Relaxing spa bath and found a cash surprise',
    'Vibrant colors, sweet scent & found a $10 bill!',
    'Best bath bomb ever - moisturizing and found cash!',
    'Huge fizzer, gorgeous water swirls & real money!',
  ],
  comments: [
    'This {name} turned my bath into a soothing spa retreat! The colors and fizz were stunning, and the natural oils left my skin feeling completely hydrated without any greasy residue. Once it fully dissolved, the waterproof capsule floated to the surface with real cash!',
    'Smells absolutely divine! Highly fragrant and fizzed for several minutes releasing beautiful swirls in the water. Opening the floating capsule to reveal my cash prize was such a thrill after a long workday.',
    'Hands down the best bath bomb I have tried. Gentle on sensitive skin, fantastic aroma that filled the whole bathroom, and the cash surprise tucked inside was totally worth it.',
    'Bought this as a self-care gift. The fizz lasted so long, the aroma was heavenly, and discovering the sealed cash capsule made bath time extra exciting.',
  ],
};

const BATH_BOMB_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'Incredible fizz, moisturizing oils & gorgeous ring reveal!',
    'Turned bath time into a luxury spa - loved the ring!',
    'Smells divine, skin felt so silky & beautiful jewelry inside',
    'The capsule floated right to the top with a sparkling ring!',
    'Huge fizzer, gorgeous water color, and sparkling jewelry',
    'Luxury soaking experience with a sparkling surprise',
  ],
  comments: [
    'This {name} turned my bath into a soothing spa retreat! The colors and fizz were stunning, and the natural oils left my skin feeling completely hydrated without any greasy residue. Once it fully dissolved, the waterproof capsule floated to the surface with a gorgeous sparkling ring!',
    'Smells absolutely divine! Highly fragrant and fizzed for several minutes releasing beautiful swirls. Opening the floating capsule to reveal my jewelry prize was such a thrill after a long workday. It appraised for $75!',
    'Hands down the best bath bomb I have tried. Gentle on sensitive skin, fantastic aroma that filled the whole bathroom, and the sparkling ring tucked inside was totally worth it.',
    'Such a fun, fizzy treat! Made my skin feel silky smooth and the ring reveal was dazzling. Beautiful design that sparkles brightly in the light.',
  ],
};

const WAX_MELT_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'Strong scent throw in my warmer & found real cash!',
    'Lasted for days in my electric warmer - found my cash prize!',
    'Filled my whole house with aroma and loved the cash reveal',
    'Super fragrant wax melt cubes with real money inside',
    'Clean aroma throw and an exciting cash reveal',
    'Awesome throw and found cash in the melt pool!',
  ],
  comments: [
    'Popped two cubes of {name} into my electric wax warmer and within 15 minutes my whole open-concept living area smelled incredible. The scent lingered for days, and discovering the sealed foil surprise packet in the melt pool with real cash was so cool!',
    'These wax melts are super fragrant and clean. Love the natural soy blend. After melting it down in my warmer, I lifted out the protected pouch with crisp cash inside. Very impressed with the quality!',
    'Hands down the best wax melts I have ever used. Strong aroma throw, long-lasting fragrance, and the cash reveal in the melt pool adds such a fun, unique element.',
    'The scent throw on this {name} is unmatched! Just one cube filled my kitchen and living room with amazing aroma, and retrieving the cash prize made my weekend.',
  ],
};

const WAX_MELT_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'Strongest scent throw in my warmer & gorgeous jewelry reveal!',
    'Lasted for days in my electric warmer - found a sparkling ring!',
    'Delicious aroma throw and found fine jewelry in the melt pool',
    'Super fragrant cubes with an exciting jewelry reveal',
    'My warmer smells amazing and the jewelry is stunning',
    'Aroma lasts for days and the ring is breathtaking',
  ],
  comments: [
    'Popped two cubes of {name} into my electric warmer and within 15 minutes my whole open-concept living area smelled incredible. The scent lingered for days, and discovering the sealed foil surprise packet in the melt pool was so cool! Revealed a sparkling ring that fits true to size!',
    'These wax melts are super fragrant and clean. Love the natural soy blend. After melting it down in my warmer, I used tweezers to lift out the protected pouch and found a gorgeous ring appraised at $80. Very impressed with the quality!',
    'Hands down the best wax melts I have ever used. Strong scent throw, long-lasting aroma, and the jewelry reveal adds such a fun, unique element.',
    'Amazing fragrance that lasts much longer than other melts. The jewelry reveal inside the melted wax was super exciting and appraised right on the website.',
  ],
};

const SOAP_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'Rich creamy lather, gentle on skin & found real cash!',
    'Leaves skin so soft and hydrated - love the cash surprise!',
    'Smells wonderful in the shower & found cash in the soap!',
    'Best handcrafted soap bar - found real money inside!',
    'Creamy suds and an exciting cash reveal!',
  ],
  comments: [
    'The lather on this {name} is incredibly creamy and luxurious. It smells so fresh and leaves my skin feeling completely soft and nourished without any dryness. As the bar wore down in the shower, the waterproof capsule appeared with real cash inside!',
    'A gorgeous artisan soap bar that is gentle on sensitive skin. The natural goat milk formula is so moisturizing and the aroma fills the whole bathroom. Reaching the protected cash capsule inside was so satisfying!',
    'High quality handcrafted soap that lasts a really long time in the soap dish. Produces rich, thick suds and the surprise reveal of real cash made washing up so much fun.',
    'Leaves skin moisturized and smelling amazing. As the bar got smaller, the sealed capsule with cash revealed itself. Love the artisan quality!',
  ],
};

const SOAP_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'Rich creamy lather, gentle on skin & gorgeous ring reveal!',
    'Leaves skin so soft and hydrated - love the jewelry surprise!',
    'Smells wonderful in the shower and found a sparkling ring!',
    'Best handcrafted soap bar - found beautiful jewelry inside!',
    'Artisan goat milk bar with a dazzling ring inside',
  ],
  comments: [
    'The lather on this {name} is incredibly creamy and luxurious. It smells so fresh and leaves my skin feeling completely soft and nourished without any dryness. As the bar wore down in the shower, the waterproof capsule appeared with a sparkling ring inside!',
    'A gorgeous artisan soap bar that is gentle on sensitive skin. The natural goat milk formula is so moisturizing and the aroma fills the whole bathroom. Reaching the protected jewelry capsule inside and finding a stunning ring was so satisfying!',
    'High quality handcrafted soap that lasts a really long time in the soap dish. Produces rich, thick suds and the surprise reveal of fine jewelry made daily showers so much fun.',
    'Super nourishing artisan soap bar that smells heavenly. Finding the sealed capsule with a sparkling ring appraised at $75 was such a delightful reward!',
  ],
};

const WINE_CANDLE_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'Stunning cut wine bottle design & found real cash!',
    'Love the cork lid, clean burn and cash prize inside!',
    'Elegant wine bottle jar, clean burn, and real cash',
    'The perfect gift for wine lovers with real money inside',
  ],
  comments: [
    'The presentation of this {name} is gorgeous! The repurposed cut wine bottle and natural cork lid look so elegant on my counter. The soy wax burned so cleanly and evenly, and revealing the sealed pouch with real cash was the highlight of my week.',
    'I am in love with this wine candle! The aroma filled my living room with rich fragrance, and once the wax melted down, I retrieved the foil pouch containing crisp cash. It is such a chic decor piece even after burning.',
    'Bought this as a housewarming gift for friends who love wine. Clean soy wax burn, wonderful room-filling aroma, and finding real cash inside made it the hit of the evening!',
  ],
};

const WINE_CANDLE_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'Stunning cut wine bottle design & heavenly aroma!',
    'Love the cork lid and the gorgeous jewelry reveal!',
    'Elegant wine bottle jar, clean burn, and sparkling ring',
    'The perfect gift for wine and candle lovers',
    'Chic cut bottle decor with a sparkling surprise',
  ],
  comments: [
    'The presentation of this {name} is gorgeous! The repurposed cut wine bottle and natural cork lid look so elegant on my counter. The soy wax burned so cleanly and evenly, and revealing the sparkling ring inside was the highlight of my week. Appraised at $80!',
    'I am in love with this wine candle! The aroma filled my living room with rich fragrance, and once the wax melted down, I retrieved the foil pouch containing my jewelry prize. It is such a chic decor piece even after burning.',
    'Bought this for a friend who loves wine and candles, and she called me ecstatic! Clean burn, no soot, divine scent, and the ring inside appraised wonderfully.',
    'Everything about this wine candle is top quality. The natural soy wax burns very slowly and evenly, and the ring revealed inside is breathtaking.',
  ],
};

const GREETING_CANDLE_CASH_TEMPLATES: ReviewTemplate = {
  titles: [
    'The sweetest gift! Loved the message & real cash inside',
    'Heartfelt greeting label, clean burn and found cash!',
    'Made the recipient so happy and found real money!',
  ],
  comments: [
    'The greeting label on this {name} is so meaningful and beautifully printed. It made the recipient so happy before even lighting it! Once burned down cleanly, the cash reveal in the gold foil was the ultimate surprise.',
    'Such a thoughtful gift idea! The message on the candle makes it so personal, and finding real cash safely sealed inside the glass jar was such an exciting moment.',
  ],
};

const GREETING_CANDLE_JEWELRY_TEMPLATES: ReviewTemplate = {
  titles: [
    'The sweetest gift! Loved the message & surprise ring',
    'Heartfelt greeting label and heavenly fragrance',
    'Beautiful presentation, clean burn, and sparkling jewelry',
    'Made the recipient smile and cry happy tears!',
  ],
  comments: [
    'The greeting label on this {name} is so meaningful and beautifully printed. It made the recipient so happy before even lighting it! Once burned, the scent threw across the entire room and the sparkling jewelry reveal was the icing on the cake.',
    'Such a thoughtful gift idea! The message on the candle makes it so personal, and the quality of the glass jar and soy wax is top-notch. Finding the protected jewelry prize inside made it unforgettable.',
  ],
};

const MUG_TEMPLATES: ReviewTemplate = {
  titles: [
    'My new favorite morning mug & exciting surprise!',
    'Sturdy ceramic mug, great design and fun prize inside',
    'Perfect gift for coffee lovers with a real surprise',
  ],
  comments: [
    'I use this {name} every single morning for my coffee! High-quality ceramic, comfortable handle, and discovering the surprise securely packaged inside was such a fun treat.',
    'Bought this as a gift for a coworker who loves coffee. The mug itself is great quality and dishwashable, and the surprise reveal made their entire week!',
  ],
};

const CANDY_TEMPLATES: ReviewTemplate = {
  titles: [
    'Delicious treats and a thrilling surprise inside!',
    'Fresh, tasty candy and found a real prize!',
    'Such a fun gift jar with a sweet reward',
  ],
  comments: [
    'The sweets in this {name} were fresh, flavorful, and so addictive! Digging in and finding the sealed surprise container was so much fun. Will definitely order again for gifts.',
  ],
};

const APPAREL_TEMPLATES: ReviewTemplate = {
  titles: [
    'Super soft tee and found a sparkling surprise!',
    'High quality cotton shirt with an awesome surprise inside',
    'Fits true to size, great fabric and loved the reveal!',
    'So comfortable and the surprise was stunning',
  ],
  comments: [
    'I love this {name}! The cotton fabric is so soft, breathable, and fits true to size. Opening the package and finding the sealed surprise pouch with an appraised prize inside made this purchase extra special!',
    'Great quality apparel! The print is crisp and vibrant, holds up beautifully in the wash, and discovering the surprise tucked inside made my day. 10/10 purchase!',
  ],
};

const CASH_CANDLE_TEMPLATES: ReviewTemplate = {
  titles: [
    'Found real cash and the scent is heavenly!',
    'Found a $10 bill in mine! Clean burning soy wax',
    'Such a fun unboxing experience and real cash inside',
    'Smells amazing and loved the $2 bill surprise',
    'Best gift surprise ever - clean burn and real cash',
    'High quality soy candle with real cash reward',
    'Rich aroma throw and crisp cash revealed!',
    'Wonderful clean burn and found cash inside',
    'The gold foil pouch had real cash - so excited!',
    'Burned evenly across the jar, delicious fragrance',
  ],
  comments: [
    'I ordered this {name} on a friend recommendation and could not be happier. The scent threw across my whole living room within 30 minutes, and after burning down I revealed a sealed gold packet with cash! Will be buying more for the holidays.',
    'The fragrance of {name} is so rich and authentic. It burned for days cleanly without any black soot. Finding the crisp surprise inside made my weekend!',
    'Gifted this to my sister for her birthday and she loved every second of it. Beautiful glass jar, incredible scent, and finding real cash sealed in the protective foil was super exciting.',
    'One of the best scented soy candles I have ever purchased. The soy wax melts evenly and the aroma fills the room without being overwhelming. The cash reveal inside is such a fun bonus!',
    'Love the quality of the glass jar and soy wax. Burned it down over the weekend and unveiled the protected pouch with crisp cash inside as promised.',
    'Burned this in my home office and everyone who walked in complimented the aroma. The cash reveal at the bottom made it twice as fun as any regular candle.',
    'Long burn time, high fragrance throw, and finding real cash sealed safely inside the wax was so thrilling. A customer for life!',
  ],
};

const JEWELRY_CANDLE_TEMPLATES: ReviewTemplate = {
  titles: [
    'Gorgeous ring reveal & heavenly room-filling scent!',
    'Appraised at $80, so pretty and fits perfectly!',
    'The ring sparkles so brightly in the light',
    'Incredible room-filling aroma and gorgeous jewelry',
    'Handcrafted perfection with a sparkling surprise',
    'My new favorite jewelry candle',
    'Stunning sparkle and the wax burns so cleanly',
    'A magical candle burning experience with fine jewelry',
    'Fabulous scent throw and gorgeous appraised ring',
    'Exceeded expectations in both fragrance and jewelry quality',
  ],
  comments: [
    'I am obsessed with this {name}! The candle itself smells like absolute luxury, and the ring I got inside is gorgeous. I checked the code online and it was appraised at $80. Beautiful design and fits true to size.',
    'Such a magical experience burning this candle. The scent throw is strong and long-lasting, and when the foil pouch appeared I could barely wait for the wax to cool. The jewelry is stunning!',
    'Handcrafted perfection. The natural soy wax burns very slowly and cleanly. Revealed a sparkling ring that I have been wearing every day since. 10/10 recommendation!',
    'Everything about this {name} feels premium, from the glass jar packaging to the fine jewelry reveal. Checked my appraisal certificate right on the website without any hassle.',
    'I bought this for date night and we both enjoyed the fragrance. When we took the capsule out, the ring inside was breathtaking. Definitely ordering again for holiday gifts!',
    'Rich room-filling fragrance that lingered for hours after blowing it out. Finding the protected jewelry pouch in the wax and opening the sparkling ring was so rewarding.',
    'High quality soy blend and cotton wicks. Burned evenly from top to bottom and the jewelry appraisal code worked instantly online. 100% satisfied!',
  ],
};

export function getTemplateForProduct(name: string, category: string, surpriseType: string): ReviewTemplate {
  const n = (name || '').toLowerCase();
  const c = (category || '').toLowerCase();
  const isCash = surpriseType === 'cash' || n.includes('cash') || n.includes('money');

  // Priority 1: Slime
  if (n.includes('slime') || c.includes('slime')) {
    return isCash ? SLIME_CASH_TEMPLATES : SLIME_JEWELRY_TEMPLATES;
  }

  // Priority 2: Bath Bomb
  if (n.includes('bath bomb') || n.includes('bath') || c.includes('bath') || n.includes('soak')) {
    return isCash ? BATH_BOMB_CASH_TEMPLATES : BATH_BOMB_JEWELRY_TEMPLATES;
  }

  // Priority 3: Wax Melts
  if (n.includes('wax melt') || n.includes('melt') || c.includes('melt')) {
    return isCash ? WAX_MELT_CASH_TEMPLATES : WAX_MELT_JEWELRY_TEMPLATES;
  }

  // Priority 4: Soaps
  if (n.includes('soap') || c.includes('soap')) {
    return isCash ? SOAP_CASH_TEMPLATES : SOAP_JEWELRY_TEMPLATES;
  }

  // Priority 5: Wine Candles
  if (n.includes('wine candle') || (n.includes('wine') && n.includes('candle')) || c.includes('wine')) {
    return isCash ? WINE_CANDLE_CASH_TEMPLATES : WINE_CANDLE_JEWELRY_TEMPLATES;
  }

  // Priority 6: Greeting Candles
  if (n.includes('greeting') || c.includes('greeting')) {
    return isCash ? GREETING_CANDLE_CASH_TEMPLATES : GREETING_CANDLE_JEWELRY_TEMPLATES;
  }

  // Priority 7: Coffee Mugs
  if (n.includes('mug') || c.includes('mug')) {
    return MUG_TEMPLATES;
  }

  // Priority 8: Candy / Sweets
  if (n.includes('candy') || c.includes('candy')) {
    return CANDY_TEMPLATES;
  }

  // Priority 9: Apparel / Clothing
  if (n.includes('shirt') || n.includes('hoodie') || n.includes('tee') || n.includes('clothing') || c.includes('clothing') || c.includes('apparel')) {
    return APPAREL_TEMPLATES;
  }

  // Priority 10: Cash Candles
  if (isCash) {
    return CASH_CANDLE_TEMPLATES;
  }

  // Priority 11: Default Jewelry Candle
  return JEWELRY_CANDLE_TEMPLATES;
}

// Simple deterministic string hash to vary selections predictably per product
function hashStr(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

// ─── 3. SEED LOGIC ─────────────────────────────────────────────────────────

export async function seedProductReviews(options: SeedReviewOptions) {
  console.log('================================================================');
  console.log('  I LOVE SURPRISES - COMPLETE PRODUCT REVIEWS SEED SCRIPT');
  console.log('================================================================');
  console.log(`Mode: ${options.dryRun ? 'DRY-RUN' : 'LIVE SEED (Persisting to PostgreSQL)'}`);
  console.log(`Target: ${options.all ? 'ALL PRODUCTS' : `Limit ${options.limit || 5000}`}`);
  if (options.productSlugOrId) {
    console.log(`Filter: Single product [${options.productSlugOrId}]`);
  }
  console.log('----------------------------------------------------------------\n');

  // Step 1: Ensure Synthetic Reviewer Users exist in PostgreSQL
  console.log('[1/4] Ensuring 100 Synthetic Reviewer Accounts in Database...');
  const syntheticUserMap: Array<{ id: string; firstName: string; lastName: string; email: string }> = [];

  for (let i = 0; i < SYNTHETIC_REVIEWERS.length; i++) {
    const rev = SYNTHETIC_REVIEWERS[i];
    const synthEmail = `${rev.firstName.toLowerCase()}.${rev.lastName.toLowerCase()}.${i + 1}@reviews.internal`;
    const synthId = `usr-synth-${String(i + 1).padStart(3, '0')}`;

    if (!options.dryRun) {
      const user = await prisma.user.upsert({
        where: { email: synthEmail },
        update: {
          firstName: rev.firstName,
          lastName: rev.lastName,
          role: 'CUSTOMER',
        },
        create: {
          id: synthId,
          email: synthEmail,
          firstName: rev.firstName,
          lastName: rev.lastName,
          passwordHash: '$2a$10$NotRealPasswordHashSyntheticReviewerAccount000000000',
          role: 'CUSTOMER',
          isActive: true,
        },
        select: { id: true, firstName: true, lastName: true, email: true },
      });
      syntheticUserMap.push({
        id: user.id,
        firstName: user.firstName || rev.firstName,
        lastName: user.lastName || rev.lastName,
        email: user.email,
      });
    } else {
      syntheticUserMap.push({ id: synthId, firstName: rev.firstName, lastName: rev.lastName, email: synthEmail });
    }
  }
  console.log(`✓ Initialized ${syntheticUserMap.length} synthetic reviewer accounts.\n`);

  // Step 2: Fetch products to process in batches
  console.log('[2/4] Counting eligible products...');
  const whereClause: any = { status: 'ACTIVE' };
  if (options.productSlugOrId) {
    whereClause.OR = [
      { id: options.productSlugOrId },
      { slug: options.productSlugOrId },
    ];
  }

  const totalEligible = await prisma.products.count({ where: whereClause });
  const targetTotal = options.all ? totalEligible : Math.min(totalEligible, options.limit || 5000);
  console.log(`✓ Targeting ${targetTotal} products out of ${totalEligible} active products.\n`);

  console.log('[3/4] Processing products and generating category-accurate reviews...');
  const BATCH_SIZE = 500;
  let totalProcessed = 0;
  let totalReviewsInserted = 0;
  let totalReviewsSkipped = 0;
  const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (let offset = 0; offset < targetTotal; offset += BATCH_SIZE) {
    const take = Math.min(BATCH_SIZE, targetTotal - offset);
    const products = await prisma.products.findMany({
      where: whereClause,
      skip: offset,
      take,
      orderBy: { id: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        surpriseType: true,
        badge: true,
        categories: { select: { name: true } },
      },
    });

    const productIds = products.map((p) => p.id);
    const existingReviews = await prisma.product_reviews.findMany({
      where: { productId: { in: productIds } },
      select: { productId: true, userId: true },
    });
    const existingSet = new Set(existingReviews.map((r) => `${r.productId}::${r.userId}`));

    const batchToInsert: any[] = [];

    for (let pIdx = 0; pIdx < products.length; pIdx++) {
      const prod = products[pIdx];
      const prodHash = hashStr(prod.id + prod.name);
      const categoryName = prod.categories?.name || prod.badge || '';
      const surpriseType = (prod.surpriseType || '').toLowerCase();
      const template = getTemplateForProduct(prod.name, categoryName, surpriseType);

      // 3 to 5 reviews per product
      const targetCount = 3 + (prodHash % 3);

      for (let rIdx = 0; rIdx < targetCount; rIdx++) {
        const uIdx = (prodHash + rIdx * 17) % syntheticUserMap.length;
        const user = syntheticUserMap[uIdx];
        const uniqueKey = `${prod.id}::${user.id}`;

        if (existingSet.has(uniqueKey)) {
          totalReviewsSkipped++;
          continue;
        }

        // Varied ratings: 80% 5-star, 16% 4-star, 4% 3-star
        const rVal = (prodHash * 11 + rIdx * 13) % 100;
        let rating = 5;
        if (rVal < 4) rating = 3;
        else if (rVal < 20) rating = 4;
        else rating = 5;

        // Distinct title and comment selection
        const tIdx = (prodHash * 13 + rIdx * 7) % template.titles.length;
        const cIdx = (prodHash * 19 + rIdx * 11) % template.comments.length;

        const cleanTitle = template.titles[tIdx].replace(/\{name\}/g, prod.name);
        const cleanComment = template.comments[cIdx].replace(/\{name\}/g, prod.name);

        // Realistic staggered date over past 150 days
        const daysAgo = 1 + ((prodHash * 3 + rIdx * 29) % 150);
        const reviewDate = new Date(Date.now() - daysAgo * 86400000);

        const record = {
          id: `rev-${prod.id.slice(0, 14)}-${user.id.slice(-6)}-${prodHash.toString(36).slice(-4)}-${rIdx}`,
          productId: prod.id,
          userId: user.id,
          rating,
          title: cleanTitle,
          comment: cleanComment,
          isVerifiedPurchase: false,
          isApproved: true,
          createdAt: reviewDate,
          updatedAt: reviewDate,
        };

        batchToInsert.push(record);
        existingSet.add(uniqueKey);
        ratingDistribution[rating] = (ratingDistribution[rating] || 0) + 1;
      }
    }

    if (!options.dryRun && batchToInsert.length > 0) {
      await prisma.product_reviews.createMany({
        data: batchToInsert,
        skipDuplicates: true,
      });
      totalReviewsInserted += batchToInsert.length;
    }

    totalProcessed += products.length;
    console.log(
      `  [Batch ${Math.floor(offset / BATCH_SIZE) + 1}] Processed ${totalProcessed}/${targetTotal} products (+${batchToInsert.length} reviews inserted)`
    );
  }

  console.log('\n================================================================');
  console.log('  SEEDING COMPLETE');
  console.log('================================================================');
  console.log(`Products Processed:  ${totalProcessed}`);
  console.log(`Reviews Inserted:    ${totalReviewsInserted}`);
  console.log(`Reviews Skipped:     ${totalReviewsSkipped}`);
  console.log('Rating Distribution:');
  console.log(`  5 Stars: ${ratingDistribution[5]}`);
  console.log(`  4 Stars: ${ratingDistribution[4]}`);
  console.log(`  3 Stars: ${ratingDistribution[3]}`);
  console.log(`  2 Stars: ${ratingDistribution[2]}`);
  console.log(`  1 Stars: ${ratingDistribution[1]}`);
  console.log('================================================================\n');

  return {
    productsEvaluated: totalProcessed,
    reviewsCreated: totalReviewsInserted,
    reviewsSkipped: totalReviewsSkipped,
    ratingDistribution,
  };
}

// CLI entry point
if (require.main === module) {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const isAll = args.includes('--all');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : (isAll ? 0 : 5000);
  const productArg = args.find((a) => a.startsWith('--product='));
  const productSlugOrId = productArg ? productArg.split('=')[1] : undefined;

  seedProductReviews({
    dryRun: isDryRun,
    limit,
    all: isAll,
    productSlugOrId,
    updateExisting: true,
  })
    .catch((err) => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
