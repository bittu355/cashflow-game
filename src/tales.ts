import type { Holding } from './listings.ts'

// One picture per subject, so the card shows what it is about. The harbour views belong to the Club.
export type Scene =
  | 'pier' | 'village' | 'market' | 'storm' | 'sunset' | 'club' | 'shipyard'
  | 'payday' | 'deals' | 'shares' | 'gold' | 'bank' | 'house' | 'townhomes' | 'apartments' | 'garages'
  | 'land' | 'shops' | 'laundromat' | 'carwash' | 'vending' | 'foodcart' | 'startup' | 'partnership'
  | 'renovation' | 'inn' | 'shopping' | 'boat' | 'travel' | 'dining' | 'clinic' | 'carrepair' | 'school'
  | 'moving' | 'baby' | 'downsized' | 'charity' | 'inspection' | 'blackout' | 'delivery' | 'audit'
  | 'lawsuit' | 'divorce' | 'windfarm' | 'airport' | 'hotel' | 'rail' | 'pet' | 'sport' | 'party' | 'showroom'
export type Story = { title: string; text: string; scene: Scene }

export function tale(scene: Scene, title: string, text: string): Story {
  return { scene, title, text }
}

export const spending = [
  { ...tale('dining', 'The last two seats', 'The cashier remembers you promised to take your family to the festival. The tickets are non-refundable.'), cost: 180, perChild: 60 },
  { ...tale('renovation', 'The kitchen is already in the van', 'The shop delivers new cupboards before the old ones come down. The installer offers to put the bill on store credit.'), cost: 1900, debt: 'store' },
  { ...tale('travel', 'An extra weekend', 'You changed your return date for a family wedding. The hotel adds two more nights and an extra bed for each child.'), cost: 320, perChild: 80 },
  { ...tale('boat', 'A boat with your name on it', 'The dealer has painted your name on the hull. Pay the balance or finance it and add a monthly bill.'), cost: 4500, debt: 'consumer' },
  { ...tale('shopping', 'The home cinema', 'The screen fits perfectly between the windows. Your credit card has room for it, but will next month’s budget?'), cost: 1300, debt: 'card' },
  { ...tale('shopping', 'Growing out of everything', 'Summer starts and nothing fits. Swimming things, sandals and new shoes go in the basket.'), cost: 90, perChild: 120 },
  { ...tale('shopping', 'Two wheels for the commute', 'You test a folding bike and ride it straight home. The shop offers a payment plan.'), cost: 1100, debt: 'store' },
  { ...tale('travel', 'No room on the last flight', 'The flight home is full. You book the last seat on tomorrow’s and charge the fare and a hotel room.'), cost: 680, debt: 'card' },
  { ...tale('dining', 'One beautiful evening', 'A birthday meal on the roof terrace turns into dinner for the entire family. The waiter brings one bill.'), cost: 240, perChild: 45 },
  { ...tale('renovation', 'Windows that open', 'The old frames let in the rain. You order new windows for every room and the fitter offers finance.'), cost: 2500, debt: 'consumer' },
  { ...tale('school', 'A new school term', 'The bookshop has set aside your stationery and a uniform for each child.'), cost: 60, perChild: 220 },
  { ...tale('shopping', 'A camera for the holiday', 'Your new camera arrives with the lens you tried in the shop. The balance is due now.'), cost: 1700, debt: 'card' },
  { ...tale('renovation', 'Repair the roof', 'At 3 a.m. the rain starts landing in the kitchen. By breakfast, Jo has patched the roof and left the invoice under a mug.'), cost: 600 },
  { ...tale('clinic', 'Unexpected dental bill', 'A cherry stone hides in a slice of pie. The dentist saves the tooth, but your insurance only covers part of the crown.'), cost: 340 },
  { ...tale('carrepair', 'A flooded engine', 'Heavy rain floods the street and your car with it. A mechanic dries out the engine before the rust sets in.'), cost: 740 },
  { ...tale('shopping', 'Replace your phone', 'One good photo, one bad grip. Your phone lands face down on the pavement and the screen stays black.'), cost: 280 },
  { ...tale('clinic', 'Unpaid leave', 'A relative needs help after surgery. You take a few weeks away from work and your employer deducts the missed shifts.'), cost: 1050 },
  { ...tale('moving', 'Moving day', 'The landlord needs your place back. You find a new one nearby, but movers and a van cost more than you planned.'), cost: 880 },
  { ...tale('travel', 'The last train home', 'A landslide closes the railway. You split a taxi and pay for a night at the only hotel with a light on.'), cost: 430 },
  { ...tale('pet', 'An evening at the vet', 'The dog has eaten something it should not have. The vet keeps it overnight and hands you the bill with the lead.'), cost: 460 },
  { ...tale('pet', 'A puppy chooses you', 'You only went to look. The puppy comes home with a bed, a crate, its injections and a bag of food.'), cost: 700 },
  { ...tale('sport', 'A year at the gym', 'The offer ends today, so you sign up for twelve months. The fee is due in one payment.'), cost: 540 },
  { ...tale('sport', 'New golf clubs', 'The club professional fits you for a full set. They feel wonderful, and the shop takes cards.'), cost: 1500, debt: 'card' },
  { ...tale('party', 'A birthday to remember', 'A cake, a hall and an entertainer. Every child in the class is invited, and so are their brothers and sisters.'), cost: 150, perChild: 110 },
  { ...tale('party', 'A wedding invitation', 'An old friend is getting married. A present, an outfit and a round for the table all add up.'), cost: 620 },
  { ...tale('shopping', 'A sofa that fits everyone', 'The old sofa finally gives way. The new one arrives on Thursday and the shop offers store credit.'), cost: 2200, debt: 'store' },
  { ...tale('shopping', 'Winter coats', 'The first frost arrives and last year’s coats no longer fit anyone.'), cost: 120, perChild: 90 },
  { ...tale('shopping', 'A watch in the window', 'You have walked past it for a month. Today the jeweller takes it out of the window for you.'), cost: 950, debt: 'card' },
  { ...tale('shopping', 'A laptop for work', 'Your old laptop will not start. You need a new one by Monday and the shop takes cards.'), cost: 1250, debt: 'card' },
  { ...tale('dining', 'Coffee every morning', 'A takeaway coffee on the way to work does not seem much. This month’s receipts say otherwise.'), cost: 130 },
  { ...tale('dining', 'Your turn to pay', 'Eight colleagues, three courses and one bill. This time it is your turn.'), cost: 310 },
  { ...tale('travel', 'A week in the sun', 'The brochure has been on the fridge all winter. You book the flights and the hotel, and the agent offers finance.'), cost: 2900, debt: 'consumer' },
  { ...tale('carrepair', 'New tyres all round', 'The mechanic shows you how little tread is left. All four tyres need replacing before the car is safe.'), cost: 520 },
  { ...tale('carrepair', 'A dent in the car park', 'Someone reverses into your door and drives away. The repair costs less than your insurance excess.'), cost: 860 },
  { ...tale('clinic', 'New glasses', 'The optician confirms what the small print has been telling you. New lenses and frames are ready in a week.'), cost: 380 },
  { ...tale('clinic', 'Braces', 'The dentist recommends braces now, before the problem gets worse. Each child needs their own.'), cost: 150, perChild: 380 },
  { ...tale('school', 'The school trip', 'The letter comes home on Friday. The coach, the tickets and a packed lunch are due on Monday.'), cost: 40, perChild: 160 },
  { ...tale('renovation', 'The boiler gives up', 'No heating and no hot water. The engineer says the boiler cannot be repaired and fits a new one.'), cost: 1350 },
  { ...tale('renovation', 'A fence blown down', 'A windy night flattens the garden fence. The neighbours agree it is yours to replace.'), cost: 480 },
  { ...tale('showroom', 'A newer car', 'The dealer offers a good price for your old car against a newer one. You can pay the difference today or finance it.'), cost: 3800, debt: 'consumer' },
  { ...tale('travel', 'A long weekend away', 'Two nights by the sea turn into three. The hotel and the meals go on your card.'), cost: 740, debt: 'card' },
  { ...tale('sport', 'Season tickets', 'Your team has been promoted. Two seats for every home game sell out within the hour, and you have them.'), cost: 880 },
] as const

// A repair lands on whoever draws it, if they own a property that earns rent.
export const repairs = [
  { title: 'A ceiling gives way', bill: 'Emergency repairs', cost: 900,
    text: (home: string) => `A pipe bursts at your ${home}. The tenant is safe. A plumber can put it right by morning.` },
  { title: 'The tenant leaves a mess', bill: 'Tenant damage', cost: 1000,
    text: (home: string) => `A tenant at your ${home} moves out owing rent and leaves damage behind. Insurance covers most of it, but not all.` },
  { title: 'A cold morning', bill: 'New boiler', cost: 600,
    text: (home: string) => `The boiler at your ${home} fails on the coldest day of the year. A new one goes in the same afternoon.` },
  { title: 'Slates in the garden', bill: 'Roof repairs', cost: 1400,
    text: (home: string) => `A gale lifts part of the roof at your ${home}. The roofer wants paying before the next rain.` },
]
// Good news for everyone who runs a business, in the order the Market deck lists them.
export const growth = [
  tale('shops', 'Word gets around', 'A good season lifts trade across town.'),
  tale('shops', 'A new estate opens', 'Two hundred new homes fill with customers.'),
  tale('shops', 'A write-up in the paper', 'The weekend paper prints a guide to the best local businesses.'),
]

export const layoffs = [
  tale('downsized', 'The last shift', 'The company closes your branch and your team is let go. A month of bills comes out of your savings while you look for work.'),
  tale('downsized', 'A name missing from the rota', 'The new rota arrives without your shifts. You pay this month’s expenses yourself and miss two turns finding a new job.'),
  tale('downsized', 'A department closes', 'The company merges two teams and cuts yours. Rent and dividends still come in, but a full month of bills is due today.'),
]
export const choices = [
  tale('deals', 'Before the office opens', 'Nell, the agent, has time to show you one listing before her first meeting. Which folder will you open?'),
  tale('deals', 'Two sealed envelopes', 'The auctioneer puts two catalogues on the counter. Pick your budget first. You can always say no after you see the numbers.'),
  tale('deals', 'Word on the street', 'Your neighbour has a small lead and a big one. You can make just one appointment today.'),
  tale('deals', 'The last appointment', 'The sellers are taking their last appointments. Look at something small you can afford today, or something big to stretch for.'),
]
// The one metal trades over a counter, not on a price board.
export const coinShop = tale('gold', 'A price in the coin shop window', 'The coin dealer has gold at today’s price. It pays no monthly income. Only the player who drew this card can buy. Anyone who owns gold can sell.')
export const exchangeStories = [
  tale('shares', 'The opening bell', 'The market opens and one price catches your eye. Only the player who drew this card can buy at today’s price. Anyone who owns units can sell.'),
  tale('shares', 'A call from your broker', 'Your broker rings with one price to offer. Buy as many units as you can afford. Neighbours who already own them can sell.'),
  tale('shares', 'Late trading', 'The dealing desk has one quote left today. A quick sale could pay off a loan, but it may cost a dividend. Only you can buy.'),
  tale('shares', 'Front-page news', 'One price is all over the business pages. Is it time for you to buy, or for owners to take a profit?'),
]

// Decks are drawn by the engine, never by a component rendering a room snapshot.
export const payday = [
  tale(
    'payday',
    'Payday',
    'Your pay slip arrives and the bills clear the same morning. What can you keep for the next opportunity?',
  ),
  tale(
    'payday',
    'The Friday envelope',
    'At the end of the shift you open your pay slip. After paying the bills, is there enough left to pay down a debt?',
  ),
  tale(
    'payday',
    'The month is settled',
    'The bank settles the month: income in, bills out. The cash left over is yours to save or invest.',
  ),
  tale(
    'payday',
    'A message from the bank',
    'Your statement is ready. Your pay has landed and the regular payments have gone out.',
  ),
  tale(
    'payday',
    'Coffee and a calculator',
    'Over breakfast you check what is left after bills. Across the table, a friend asks what you would do without a salary.',
  ),
]

export const community = [
  tale(
    'charity',
    'Empty shelves at the food bank',
    'The food bank is running low before winter. Fill its shelves and a grateful volunteer lends you a fast ferry pass.',
  ),
  tale(
    'charity',
    'Skills for new arrivals',
    'Mira teaches job skills to people new to town. Cover the room for a term in exchange for a fast ferry pass.',
  ),
  tale(
    'charity',
    'Lights in the library',
    'The library has space for a weekend money workshop. Sponsors receive a fast ferry pass.',
  ),
]

export const family = [
  tale(
    'baby',
    'A room for one more',
    'A new baby comes home. Between nursery days and the weekly shop, the household budget grows too.',
  ),
  tale(
    'baby',
    'A bigger breakfast table',
    'Another small chair joins the table. A neighbor can help with childcare, but there is a new monthly bill.',
  ),
  tale(
    'baby',
    'Three in the back seat',
    'The youngest comes home to two excited siblings. Another childcare payment starts with the next payday.',
  ),
  tale(
    'baby',
    'A full house',
    'Three children already fill every bedroom. The grandparents take them for the afternoon, and your household budget stays the same.',
  ),
]

export const ports = [
  tale('club', 'Beacon Point', 'At the foot of the lighthouse two crews wait for funding. One will put to sea, the other will bring the old light back.'),
  tale('sunset', 'Reef Gardens', 'Through the open rehearsal room windows you can hear the reef breaking. The council is ready to back a dream tonight.'),
  tale('village', 'School Hill', 'Students trace a winding path from the college to the ridge. A gift here can open a classroom or a quiet retreat.'),
  tale('pier', 'River Steps', 'A projector hums beside a stack of saplings. A film festival and a new riverbank both need a sponsor.'),
]

export const disruption = {
  Property: [
    tale(
      'storm',
      'Water in the basements',
      'A king tide floods the low streets. Hire a pumping crew tonight or risk losing rent if tenants have to move out.',
    ),
    tale(
      'inspection',
      'An inspection notice',
      'The city has moved safety checks forward. Book the evening team or risk a partial closure while you wait for an inspector.',
    ),
  ],
  Business: [
    tale(
      'blackout',
      'Blackout on the high street',
      'The power substation goes dark. A generator crew can keep your businesses open if you pay for the call-out now.',
    ),
    tale(
      'delivery',
      'A broken supply line',
      'A crash closes the motorway to your suppliers. A second haulier will bring your stock by another road today for an extra fee.',
    ),
  ],
  Shares: [
    tale(
      'shares',
      'A cut to dividends',
      'Companies are holding cash for repairs. A broker offers a one-month payout guarantee before the books close.',
    ),
    tale(
      'shares',
      'A profit warning',
      'Several companies cut their forecasts. Your funds warn of smaller distributions and offer a one-month payout guarantee.',
    ),
  ],
}

// Each listing has a reason for coming to market. The featured offer is named on the same card.
export const leads: Record<string, Story> = {
  'Vending machines': tale('vending', 'Snacks on both platforms', 'The station manager wants snack machines on both platforms. A supplier keeps them stocked and you keep a share of every sale.'),
  'Certificate of deposit': tale('bank', 'A safe place for savings', 'The bank needs steady deposits this season. It pays fixed interest every month and returns your money whenever you ask.'),
  'Online shop': tale('startup', 'A shop that never closes', 'Your cousin sells handmade bags and wants to go online. The shop needs two paydays to prove itself. If it fails there is nothing to sell.'),
  'Food cart': tale('foodcart', 'A queue at the park gates', 'A cook is moving abroad and selling her food cart with its pitch by the park. She will finance the grill if you take over before summer.'),
  'Ten acres of land': tale('land', 'A field on the edge of town', 'A farmer is selling ten acres beside the new ring road. Nothing can be built yet and the field earns nothing. Can you wait for a buyer?'),
  'Two-bed condo': tale('apartments', 'A spare key under the pot', 'Nell shows you a two-bedroom condo before the public viewing. A nurse has already asked about a year-long lease.'),
  'Coffee kiosk': tale('foodcart', 'Coffee before sunrise', 'Inez wants to run a coffee kiosk outside the station. She needs someone to buy the kiosk and take a share of every cup.'),
  'Parking spaces': tale('garages', 'The first train is full', 'Commuters are leaving cars on side streets. The garage next to the station has a few spaces for sale.'),
  'Starter house': tale('house', 'A first set of keys', 'An older three-bedroom house comes up two streets from the school. A young family wants to rent it for at least two years.'),
  'Studio flat': tale('apartments', 'One room, one tenant', 'A studio above the high street is for sale. Students queue for places like this every autumn.'),
  'Game arcade': tale('vending', 'Coins on the counter', 'A retiring operator will finance the machines if you take the keys to the arcade before the school holidays.'),
  'Mobile app': tale('startup', 'A guide in your pocket', 'A developer wants to turn her bus timetable into an app. The city will test it over the next two paydays.'),
  'Fixer-upper house': tale('renovation', 'A roof with a hole', 'The owner is selling cheap. There is no rent until repairs finish in two paydays, but the mortgage starts now.'),
  'Café partnership': tale('shops', 'An extra seat at the table', 'A family wants a quiet partner to pay for a bigger café. They reserve the right to buy you out.'),
  'One-bed condo': tale('apartments', 'A flat above the park', 'A retired couple is selling their one-bedroom condo to move nearer the grandchildren. A hospital porter wants to rent it.'),
  'Ice cream van': tale('foodcart', 'A chime in the street', 'The ice cream seller is hanging up his apron. The van, the round and the freezer loan can all be yours before the heatwave.'),
  'Family house': tale('house', 'Room for a swing', 'A three-bedroom house with a garden is priced to sell this week. The agent already has a family waiting to rent it.'),
  Fourplex: tale('townhomes', 'Four front doors', 'A landlord is retiring and selling four homes under one roof. All four tenants want to stay.'),
  Duplex: tale('townhomes', 'Two front doors', 'Both families in a brick duplex want to stay. The owner is moving away and needs a buyer this week.'),
  'Sandwich shop': tale('shops', 'The lunchtime rush', 'Two offices have opened across the road from a sandwich shop. The founder wants to sell while the queue is long.'),
  'Eight-unit apartments': tale('apartments', 'Eight front doors', 'The owner has a week to move abroad. Eight families want to stay, and the lender will keep the loan in place.'),
  'Three-bed house': tale('house', 'A house near the school', 'A teacher is moving away and has lined up a tenant for her three-bedroom house. The mortgage is substantial.'),
  'Pizza franchise': tale('shops', 'A slice of the business', 'A pizza chain is offering its last local franchise. The brand supplies the menu and the training. You pay for the ovens.'),
  'Lock-up garages': tale('garages', 'A row of green doors', 'A row of lock-up garages behind the terraces is up for sale. Tradespeople rent them for their tools and vans.'),
  'Car wash': tale('carwash', 'A queue on a sunny Saturday', 'The owner of the only automatic car wash in town is retiring. The machines are financed and the queue reaches the road.'),
  'Rental cottages': tale('house', 'A lane of blue doors', 'A builder has finished a row of cottages. The hospital wants to rent the lot for its staff.'),
  'Row of shops': tale('shops', 'Flour on the floorboards', 'The new bakery has turned a quiet corner into a busy one. Three shops on the block are up for sale together.'),
  'Twenty acres of land': tale('land', 'The fenced field', 'A railway spur may turn twenty empty acres into a depot. Until the planners decide, the land earns nothing.'),
  'Clinic partnership': tale('clinic', 'The fourth partner', 'Three doctors are buying their clinic building together and want a silent partner. They may buy your stake back later.'),
  'Twelve-unit apartments': tale('apartments', 'A block by the works', 'Twelve apartments go on sale as a single lot. The rent roll looks generous, but one roof covers every unit.'),
  Laundromat: tale('laundromat', 'Closing time at the laundry', 'A self-service laundromat is being sold with all its machines. The seller will finance them.'),
  Triplex: tale('townhomes', 'Three front doors', 'A builder has split one tall house into three homes. Two are let already and a third tenant is waiting.'),
  'Courier franchise': tale('delivery', 'Parcels before breakfast', 'A parcel company is selling its local franchise: two vans, a depot and a round that grows every month.'),
  'Bed and breakfast': tale('inn', 'Six rooms and a garden', 'A couple is retiring from their bed and breakfast. Bookings run to the end of summer and the loan can stay in place.'),
  'Apartment complex': tale('apartments', 'Twenty-four mailboxes', 'A developer needs cash for the next project and is selling a 24-unit complex. Few buyers can cover the down payment.'),
  'Self-storage units': tale('garages', 'Boxes behind every door', 'Sixty storage units sit behind one gate on the bypass. People pay each month to keep what does not fit at home.'),
  'Offshore wind farm': tale('windfarm', 'A wind farm changes hands', 'The grid has signed a long supply agreement. The builder wants to sell the operating business to start the next farm.'),
  'Reef ferry fleet': tale('pier', 'Five islands, one ticket', 'Rival ferry captains want to run a single timetable. They need an owner to bring the whole fleet under one roof.'),
  'Cold storage network': tale('delivery', 'The frozen corridor', 'A seafood exporter wants your cold rooms at every port. Buy the regional network and take on its power bill.'),
  'Island air service': tale('airport', 'The runway reopens', 'The island airport is taking flights again. A regional airline is selling its routes and aircraft as a single business.'),
  'Drydock works': tale('shipyard', 'A yard big enough', 'The port has one drydock large enough for the new ferries. The owner is retiring with two years of repairs booked.'),
  'Marine cable company': tale('club', 'A line across the strait', 'Three island councils have signed up for faster internet. The contractor needs an owner for the undersea network.'),
  'Clifftop lodge': tale('hotel', 'Rooms above the clouds', 'A travel magazine put the lodge on its cover. The owners will sell before the first winter bills arrive.'),
  'City tram trust': tale('rail', 'The midnight tram', 'The city wants a late service from the docks. The tram trust is opening a round of funding to Club members.'),
  'Shipyard studios': tale('shipyard', 'From ship hulls to film sets', 'A director wants to turn the old sheds into soundstages. The project needs a landlord willing to finance the conversion.'),
  'Marina hotel': tale('hotel', 'The hotel at Pier Nine', 'The lobby is full for the first time in years. An operator wants a long lease if you buy the waterfront hotel.'),
  'Freight terminal': tale('shipyard', 'A bid for the east pier', 'The city is selling the terminal used by its biggest freight carriers. A tenant has signed, but you must pay for the whole site in cash.'),
  'Estuary rail fund': tale('rail', 'A rail line after dark', 'The last gap in the estuary route is closing. A transport fund gives members a share of future freight income.'),
}

// The second and later cards of one kind. Each explains why its price, loan and income differ.
export const variants: Record<string, Story[]> = {
  'Two-bed condo': [
    tale('apartments', 'A quick sale on the third floor', 'The owner has taken a job abroad and wants a fast sale. The down payment is small, but so is what is left after the mortgage.'),
    tale('apartments', 'The corner flat', 'A corner condo with a long-standing tenant comes up at a fair price. Half the cost is cash, so the mortgage stays light.'),
    tale('apartments', 'A repossession', 'The bank is selling a repossessed condo for almost nothing down. The rent does not cover the mortgage, so it costs you each month until a buyer comes.'),
  ],
  'One-bed condo': [tale('apartments', 'Near the hospital', 'A one-bedroom condo two streets from the hospital. Nurses on short contracts keep it let all year.')],
  'Studio flat': [tale('apartments', 'A room over the chemist', 'A tiny studio comes with a big mortgage. A student pays the rent, and very little is left over.')],
  'Starter house': [tale('house', 'Almost nothing down', 'A builder will hand over a small house for a token deposit if you take on the loan. The rent barely covers it. Would a buyer pay more later?')],
  'Family house': [tale('house', 'The house with the apple tree', 'A well-kept family house costs every dollar a small deal can. The tenants have just signed for three more years.')],
  'Certificate of deposit': [tale('bank', 'A larger certificate', 'The bank offers a better rate on a bigger deposit. It is safe and you can cash it in at any time, but it will not make you rich.')],
  'Online shop': [tale('startup', 'Handmade, shipped anywhere', 'A neighbour makes furniture and needs a partner to sell it online. Two paydays will show whether the orders come in.')],
  'Mobile app': [tale('startup', 'An app for market traders', 'A developer has built a till app for stallholders. A bigger stake pays more if the trial works and loses more if it does not.')],
  'Ten acres of land': [tale('land', 'Scrub by the old quarry', 'Ten rough acres beyond the quarry are going cheap. Nobody can build there yet and the land earns nothing.')],
  'Vending machines': [tale('vending', 'Machines in the sports centre', 'The sports centre wants drinks machines in its hall. More machines cost more to buy and take more coins.')],
  'Food cart': [tale('foodcart', 'A cart outside the stadium', 'A food cart with a match-day pitch needs little cash. Most of the price is a loan on the grill and the trailer.')],
  'Parking spaces': [tale('garages', 'Spaces behind the high street', 'Shop staff rent spaces by the month behind the high street. The plot is mostly paid for.')],
  'Fixer-upper house': [tale('renovation', 'Good bones, bad wiring', 'A solid house needs new wiring before anyone can live there. You pay more up front and borrow less. Rent starts after two paydays.')],
  'Three-bed house': [
    tale('house', 'A house on the bus route', 'A three-bedroom house on the bus route needs the smallest deposit a big deal allows. The loan is large and takes much of the rent.'),
    tale('house', 'Newly painted, fully let', 'The seller has just redecorated and found a tenant. You pay more cash, borrow less and keep more of the rent.'),
    tale('house', 'A street on the way up', 'New shops are opening nearby and prices are rising. Today the rent does not cover the mortgage. This one is a bet on a buyer.'),
  ],
  'Rental cottages': [tale('house', 'Cottages by the college', 'The college leases a row of cottages for visiting staff. The lease is long and the loan is modest.')],
  Duplex: [
    tale('townhomes', 'Upstairs, downstairs', 'A house split into two flats is on the market. Both are let, and the deposit is as low as a big deal goes.'),
    tale('townhomes', 'Twins on the avenue', 'A pair of matching homes share one wall and one garden. The owner wants a larger deposit and offers a small loan.'),
    tale('townhomes', 'One side empty', 'One half of this duplex has stood empty for months. The price reflects it, and so does the rent.'),
  ],
  Triplex: [tale('townhomes', 'Three floors, three leases', 'Each floor of a town house has its own tenant and its own lease. The seller wants most of the price in cash.')],
  Fourplex: [
    tale('townhomes', 'Four flats and a big loan', 'The lender will finance most of this fourplex for a buyer it trusts. Four rents come in and a large payment goes out.'),
    tale('townhomes', 'Four homes by the park', 'Four tidy flats overlook the park and rarely fall empty. The price is firm.'),
    tale('townhomes', 'Tired but full', 'This fourplex needs paint and new carpets. All four tenants pay on time, though the rents are low.'),
  ],
  'Eight-unit apartments': [
    tale('apartments', 'Eight flats above the bakery', 'The baker owns the whole building and wants to retire. The bank will lend most of the price to the right buyer.'),
    tale('apartments', 'A block with a waiting list', 'Eight modern flats near the station have a list of people waiting to move in. The seller knows it and wants more cash.'),
    tale('apartments', 'Eight doors, two empty', 'Two of the eight flats need work before they can be let. The rent roll is lower until someone does it.'),
  ],
  'Twelve-unit apartments': [tale('apartments', 'Twelve flats by the station', 'Commuters fill a twelve-flat block by the station. It needs a large deposit, and the loan is smaller for it.')],
  'Apartment complex': [tale('apartments', 'Sold by the pension fund', 'A pension fund took this complex back from a failed developer and wants it off its books. Only a buyer with deep pockets can step in.')],
  'Row of shops': [tale('shops', 'The parade by the school', 'A hairdresser, a newsagent and a café share a parade by the school gates. The seller has paid off most of the loan.')],
  'Lock-up garages': [tale('garages', 'Garages behind the flats', 'Residents of a block with no parking rent the garages behind it. The deposit is the lowest a big deal allows.')],
  'Self-storage units': [tale('garages', 'Storage by the motorway', 'A larger storage site by the motorway junction is nearly full. It costs more, and each unit pays a little more too.')],
  'Car wash': [tale('carwash', 'Two bays and a vacuum', 'A newer car wash on the main road has two bays and a smaller loan. The owner wants more cash for it.')],
  Laundromat: [tale('laundromat', 'The laundry by the flats', 'A laundromat under a block of flats needs new machines. The seller will finance them if you take it as it is.')],
  'Clinic partnership': [tale('clinic', 'A dental practice expands', 'Two dentists are adding a second surgery and want a silent partner. They may buy your stake back later.')],
  'Twenty acres of land': [tale('land', 'Fields beside the motorway', 'Twenty acres by the motorway junction are cheaper than most. Planners have turned down one scheme already.')],
}

type Buyer = { name: string; motive: string; closing: string }
export const owners: Record<string, Buyer> = {
  'Ten acres of land': {
    name: 'A home builder', motive: 'The ring road has opened and a builder wants your ten acres for a street of new houses.',
    closing: 'The builder’s sign goes up before the ink is dry.',
  },
  'Twenty acres of land': {
    name: 'North Rail', motive: 'The freight line needs a new depot, and the board has approved a site purchase.',
    closing: 'A train whistle sounds as the surveyors put the first stakes in the ground.',
  },
  'Eight-unit apartments': {
    name: 'The residents', motive: 'Eight families have pooled their savings to buy the block they live in.',
    closing: 'Each family carries a new key home from the meeting.',
  },
  'Twelve-unit apartments': {
    name: 'The factory union', motive: 'The union wants twelve homes close enough for the dawn shift.',
    closing: 'Workers meet in the courtyard to plan the first round of repairs.',
  },
  'Apartment complex': {
    name: 'A pension fund', motive: 'A pension fund is buying well-kept rental blocks and has shortlisted your complex.',
    closing: 'The fund’s manager shakes hands with the caretaker and asks about the boiler.',
  },
  'Fixer-upper house': {
    name: 'Dara, a carpenter', motive: 'Dara wants a house she can finish herself and has saved enough to make an offer.',
    closing: 'By morning her van is on the drive and the front door is off its hinges.',
  },
  'Two-bed condo': {
    name: 'Rae, the tenant',
    motive: 'After three summers growing tomatoes on the balcony, Rae wants to own the condo as well as rent it.',
    closing: 'Rae takes the keys and sends you home with a basket of tomatoes.',
  },
  'Studio flat': {
    name: 'A student’s parents', motive: 'Two parents would rather buy a studio than pay three more years of rent for their daughter.',
    closing: 'They measure the window for curtains before they leave.',
  },
  'One-bed condo': {
    name: 'A first-time buyer', motive: 'A young nurse has saved a deposit and wants to stop renting. Your condo is in her budget.',
    closing: 'She collects the keys on her lunch break.',
  },
  Triplex: {
    name: 'A property investor', motive: 'An investor is buying small blocks on your street and offers to take all three homes.',
    closing: 'The investor is already measuring up next door.',
  },
  'Starter house': {
    name: 'The Okafor family', motive: 'Your tenants have saved a deposit and want to buy the house their children grew up in.',
    closing: 'The children mark their heights on the kitchen door, in pen this time.',
  },
  'Family house': {
    name: 'A relocating engineer', motive: 'An engineer starts work in town next month and needs a family home with a garden.',
    closing: 'The removal van arrives the same afternoon.',
  },
  'Three-bed house': {
    name: 'Lina, an architect',
    motive: 'Lina has walked past your house for years. Her growing practice needs a home office before the next commission.',
    closing: 'Lina sets her drawing board in the front room.',
  },
  'Parking spaces': {
    name: 'Central Taxi Co.',
    motive: 'Drivers need a base between airport runs. Your spaces would put them a block from the trains.',
    closing: 'The first yellow cab pulls in before the new signs go up.',
  },
  'Lock-up garages': {
    name: 'A classic car club', motive: 'The club has outgrown its barn and wants a dry garage for every member.',
    closing: 'A line of polished bonnets waits outside for the keys.',
  },
  'Self-storage units': {
    name: 'A national storage chain', motive: 'A storage chain is buying independent sites and yours fills a gap on its map.',
    closing: 'The new sign is twice the size of the old one.',
  },
  Fourplex: {
    name: 'A housing co-op',
    motive: 'The four tenants have formed a co-op. Owning the roof would let them set their own rents.',
    closing: 'They take down the rent notice and pin up their first meeting agenda.',
  },
  Duplex: {
    name: 'The Chen family',
    motive: 'Two generations want to live one staircase apart. Both households have signed the same offer.',
    closing: 'Two moving vans arrive together. The family sets one long table in the garden.',
  },
  'Rental cottages': {
    name: 'Cedar Hospital',
    motive: 'The night team needs homes close enough to walk to work. The board has approved a bid for every cottage.',
    closing: 'The first night nurse walks home in seven minutes instead of catching two buses.',
  },
  'Row of shops': {
    name: 'Rose Street Foods',
    motive: 'A bakery wants to link the shops with a shared kitchen. Your block is the last piece of the plan.',
    closing: 'The builders mark out the new kitchen. The bakery stays open next door.',
  },
  'Clifftop lodge': {
    name: 'Cloudline Retreats',
    motive: 'A hiking company has sold out its next season. It wants the lodge for its guides and guests.',
    closing: 'The guides hang trail maps where the old booking desk used to be.',
  },
  'Shipyard studios': {
    name: 'Lantern Pictures',
    motive: 'A film series just got a second season. The producers want to own the sets rather than move again.',
    closing: 'The crew cancels the moving trucks and starts work on the next set.',
  },
  'Marina hotel': {
    name: 'The Coral Group',
    motive: 'A hotelier wants a flagship by the water and has made you a bid before the regatta.',
    closing: 'The new sign is lit just as the first racing yacht comes in.',
  },
  'Freight terminal': {
    name: 'Eastbound Cargo',
    motive: 'Container traffic has doubled on the east pier. The carrier wants to control its own unloading times.',
    closing: 'The carrier adds a night shift and clears the queue by dawn.',
  },
}
export const buyers: Record<Holding['kind'], Buyer[]> = {
  Property: [
    {
      name: 'The waterfront trust',
      motive:
        'A new tram stop is planned nearby. The trust is buying property along the line before construction starts.',
      closing: 'The survey crew arrives to mark out the tram stop the very next morning.',
    },
    {
      name: 'Avery & Sons',
      motive:
        'A family developer needs one more address to complete a neighborhood project. Their financing expires tonight.',
      closing: 'The youngest Avery rushes the deed to the bank with ten minutes to spare.',
    },
    {
      name: 'Harbor Pension Fund',
      motive:
        'The fund is looking for rental income for retired dockworkers. Your building made the shortlist.',
      closing: 'The trustees add the first rent cheque to the dockworkers’ pension fund.',
    },
  ],
  Business: [
    {
      name: 'The staff partnership',
      motive:
        'The team has pooled its savings. They want to own the place they have spent years building.',
      closing: 'Everyone takes a turn signing. Tomorrow they come to work as owners.',
    },
    {
      name: 'West Quay Group',
      motive:
        'A competitor needs a local operation before the summer season. Buying yours would save a year of setup.',
      closing: 'West Quay keeps the local team and starts taking summer bookings.',
    },
    {
      name: 'Mira, a local founder',
      motive:
        'Mira has sold her first business. She wants to buy an established operation instead of starting from scratch.',
      closing: 'Mira skips the launch party and spends her first day meeting customers.',
    },
  ],
  Shares: [
    {
      name: 'Beacon Capital',
      motive:
        'A fund needs to finish a large purchase before the market closes. It will pay extra for your shares today.',
      closing: 'Your trade is the last one Beacon needed before the closing bell.',
    },
    {
      name: 'Island Savings',
      motive:
        'A savings club has cash to invest. It wants your entire position in one trade before its annual meeting.',
      closing: 'At the annual meeting, members vote to save their first dividend for a rainy day.',
    },
    {
      name: 'Keel Partners',
      motive:
        'A portfolio manager is short of the stake promised to clients. Your shares could close the gap.',
      closing: 'The manager calls the last investor to confirm the purchase is complete.',
    },
  ],
}
