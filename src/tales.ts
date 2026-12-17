import type { Holding } from './listings.ts'

export type Scene = 'pier' | 'village' | 'market' | 'storm' | 'sunset' | 'club' | 'shipyard'
export type Story = { title: string; text: string; scene: Scene }

export function tale(scene: Scene, title: string, text: string): Story {
  return { scene, title, text }
}

function event(scene: Scene, title: string, text: string, delta: number) {
  return { ...tale(scene, title, text), delta }
}

export const life = [
  event(
    'storm',
    'Repair the roof',
    'At 3 a.m. the rain starts landing in the kitchen. By breakfast, Jo has patched the roof and left the invoice under a mug.',
    -850,
  ),
  event(
    'pier',
    'Weekend commission',
    'A visitor wants a hand-drawn map of the old waterfront. You spend Sunday tracing alleys and get paid at the last ferry.',
    650,
  ),
  event(
    'village',
    'Unexpected dental bill',
    'A cherry stone hides in a slice of pie. The dentist saves the tooth, but your insurance only covers part of the crown.',
    -480,
  ),
  event(
    'storm',
    'Storm damage',
    'The tide pushes salt water through the garage. A mechanic dries out the engine before the corrosion sets in.',
    -1050,
  ),
  event(
    'market',
    'Festival bonus',
    'The lantern festival sells out. You stay late to count tickets, and the organizers split the extra takings with the crew.',
    750,
  ),
  event(
    'pier',
    'Replace your phone',
    'One good photo of the dolphins, one bad grip. The dockhand fishes out your phone, but the screen stays black.',
    -390,
  ),
  event(
    'sunset',
    'Royalty cheque',
    'A photo you took of the lighthouse is on the new ferry timetable. A small licensing cheque lands in your mailbox.',
    520,
  ),
  event(
    'village',
    'Unpaid leave',
    'A relative needs help after surgery. You take a few weeks away from work and your employer deducts the missed shifts.',
    -1500,
  ),
  event(
    'market',
    'A room above the bakery',
    'The landlord needs the upstairs room back. You find a new place nearby, but movers and a van cost more than you planned.',
    -1260,
  ),
  event(
    'pier',
    'The lost crate',
    'You spot a missing crate of handmade sails on the wrong pier. A relieved sailmaker pays the reward posted in the window.',
    340,
  ),
  event(
    'storm',
    'The last train home',
    'A landslide closes the coastal railway. You split a taxi and pay for a night at the only inn with a light on.',
    -620,
  ),
  event(
    'market',
    'The meter was wrong',
    'The power company checks a faulty meter on your street. Three months of overcharges come back in one payment.',
    410,
  ),
]

export const spending = [
  { ...tale('market', 'The last two seats', 'The cashier remembers you promised to take your family to the festival. The tickets are non-refundable.'), cost: 260, perChild: 95 },
  { ...tale('village', 'The kitchen is already in the van', 'The shop delivers new cupboards before the old ones come down. The installer offers to put the bill on store credit.'), cost: 2800, debt: 'store' },
  { ...tale('sunset', 'An extra weekend', 'You changed your return date for the regatta. The hotel adds two more nights and an extra bed for each child.'), cost: 450, perChild: 120 },
  { ...tale('pier', 'A boat with your name on it', 'The dealer has painted your name on the hull. Pay the balance or finance it and add a monthly bill.'), cost: 5800, debt: 'consumer' },
  { ...tale('market', 'The home cinema', 'The screen fits perfectly between the windows. Your credit card has room for it, but will next month’s budget?'), cost: 1850, debt: 'card' },
  { ...tale('village', 'Growing out of everything', 'The city pool opens for summer. Passes, goggles and new shoes go in the basket.'), cost: 120, perChild: 180 },
  { ...tale('pier', 'Two wheels for the commute', 'You test a folding bike and take it straight onto the ferry. The shop offers a payment plan.'), cost: 1600, debt: 'store' },
  { ...tale('storm', 'No room on the last flight', 'The overnight train is full. You book a cabin on the mail boat and charge the last-minute fare.'), cost: 970, debt: 'card' },
  { ...tale('sunset', 'One beautiful evening', 'A birthday meal on the roof terrace turns into dinner for the entire family. The waiter brings one bill.'), cost: 340, perChild: 65 },
  { ...tale('village', 'Moving up a floor', 'The apartment upstairs has a view of the bay. You order windows that open all the way.'), cost: 3600, debt: 'consumer' },
  { ...tale('market', 'A new school term', 'The bookshop has set aside your stationery and a uniform for each child.'), cost: 80, perChild: 330 },
  { ...tale('pier', 'A camera for the crossing', 'Your new camera arrives with the lens you tried at the ferry terminal. The balance is due now.'), cost: 2400, debt: 'card' },
] as const

export const layoffs = [
  tale('storm', 'The last shift', 'Floodwater reaches the office. Your team is sent home unpaid while the building dries. The bank still expects its interest.'),
  tale('pier', 'A name missing from the rota', 'The winter timetable arrives without your shifts. An old colleague offers a place on the next training course.'),
  tale('market', 'A department closes', 'The company merges two teams and cuts yours. Rent and dividends still come in while you look for a new job.'),
]
export const choices = [
  tale('pier', 'The early boat', 'Nell leaves at sunrise. She has time to introduce you to one seller before she boards. Which part of town will you visit?'),
  tale('market', 'Two sealed envelopes', 'The auctioneer puts two catalogues on the counter. Pick your budget first. You can always say no after you see the numbers.'),
  tale('village', 'Word on the street', 'Your neighbour has a lead at the local shop and another at the docks. You can make just one appointment today.'),
  tale('sunset', 'A meeting at dusk', 'The owners are taking their last appointments. Walk down to the waterfront or visit a smaller business nearby.'),
]
export const exchangeStories = [
  tale('market', 'The opening bell', 'The price board flips above the fish market. Everyone in the city can buy or sell at these prices before the bell closes.'),
  tale('pier', 'News from the mainland', 'The ferry brings fresh orders and a new set of prices. A neighbour who held on through the last dip is ready to trade.'),
  tale('sunset', 'Late trading', 'The night desk takes one order per investor. A quick sale could pay off a loan, but it may cost you a dividend.'),
  tale('shipyard', 'Who won the contract?', 'A shipbuilder wins a tender and the price board lights up. Is it time to buy or take a profit?'),
]

// Decks are drawn by the engine, never by a component rendering a room snapshot.
export const payday = [
  tale(
    'pier',
    'First ferry, fresh pay',
    'The crew is still tying up when your bank pings. Bills have cleared. What can you keep for the next opportunity?',
  ),
  tale(
    'market',
    'The Friday envelope',
    'At the end of the shift you open your pay slip. After paying the bills, is there enough left to pay down a debt?',
  ),
  tale(
    'village',
    'Rent day on Cedar Lane',
    'A row of porch lights comes on as the bank settles the month. The cash left after bills is yours to save or invest.',
  ),
  tale(
    'sunset',
    'One last stop',
    'The bank closes in five minutes. A teller catches you on the steps with your monthly statement.',
  ),
  tale(
    'pier',
    'A seat by the window',
    'Over breakfast you check what is left after bills. Across the table, a friend asks what you would do without a salary.',
  ),
]

export const community = [
  tale(
    'market',
    'The empty classroom',
    'The night school needs supplies. Help stock the classroom and the school will share its fast ferry pass with you.',
  ),
  tale(
    'pier',
    'A knot worth knowing',
    'Mira wants to teach dock work to new arrivals. Cover the room and ropes in exchange for a fast ferry pass.',
  ),
  tale(
    'village',
    'Lights in the library',
    'The library has space for a weekend money workshop. Sponsors can use the express boat to cross the bay.',
  ),
]

export const family = [
  tale(
    'village',
    'A room for one more',
    'A new baby comes home. Between nursery days and the weekly shop, the household budget grows too.',
  ),
  tale(
    'market',
    'A bigger breakfast table',
    'Another small chair joins the table. A neighbor can help with childcare, but there is a new monthly bill.',
  ),
  tale(
    'sunset',
    'Three sets of footprints',
    'The youngest joins the other two on the beach. Another childcare payment starts with the next payday.',
  ),
  tale(
    'pier',
    'A day on the jetty',
    'The kids spend the afternoon counting boats with their grandparents. Your household budget stays the same.',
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
      'village',
      'An inspection notice',
      'The city has moved safety checks forward. Book the evening team or risk a partial closure while you wait for an inspector.',
    ),
  ],
  Business: [
    tale(
      'storm',
      'Blackout on the quay',
      'The power substation goes dark. A generator crew can keep your shops open if you pay for the call-out now.',
    ),
    tale(
      'shipyard',
      'A broken supply line',
      'A barge blocks the freight canal. A truck company will move your supplies by road today for an extra fee.',
    ),
  ],
  Shares: [
    tale(
      'market',
      'A cut to dividends',
      'Companies are holding cash for repairs. A broker offers a one-month payout guarantee before the books close.',
    ),
    tale(
      'storm',
      'Shipping slows down',
      'The port cuts its forecast. Your funds warn of smaller distributions and offer a one-month payout guarantee.',
    ),
  ],
}

// Each listing has a reason for coming to market. The featured offer is named on the same card.
export const leads: Record<string, Story> = {
  'Lighthouse deposit': tale('pier', 'Savings by the sea', 'A local bank needs stable deposits for the season. It offers fixed interest and promises to repay your deposit on request.'),
  'Oyster nursery': tale('village', 'One tray of oysters', 'An island grower needs two paydays to prove the new beds are safe. If the trial fails there is nothing to sell.'),
  'Salt marsh plot': tale('sunset', 'A line on a map', 'A surveyor marks a possible path across the marsh. No building is allowed yet. Can you wait for a buyer?'),
  'Boardwalk arcade': tale('pier', 'Coins on the counter', 'A retiring operator will finance the machines if you take the keys before the summer crowds arrive.'),
  'Tidepool maps': tale('market', 'A guide in your pocket', 'A guide wants to turn her pencil maps into an app. A ferry company will test it over the next two paydays.'),
  'Slipway workshop': tale('storm', 'A roof with a hole', 'The landlord is selling cheap. There is no rent until repairs finish in two paydays, but the mortgage starts now.'),
  'Tea bar share': tale('market', 'An extra seat at tea', 'A family wants a quiet partner to pay for a bigger counter. They reserve the right to buy you out.'),
  'Cedar apartments': tale('village', 'Eight front doors', 'The owner has a week to move abroad. Eight families want to stay, and the lender will keep the loan in place.'),
  'North pier land': tale('shipyard', 'The fenced yard', 'A railway spur may turn an empty yard into a depot. Until the planners decide, it earns nothing.'),
  'Ice plant stake': tale('shipyard', 'The fourth partner', 'Fishing crews are buying the old ice plant together. The founding partners may buy your stake back later.'),
  'Dockyard rentals': tale('shipyard', 'A block by the dry dock', 'Twelve apartments go on sale as a single lot. The rent roll looks generous, but one roof covers every unit.'),
  'Laundry network': tale('market', 'Closing time at the laundry', 'Four self-service laundries are being sold together. The seller will finance the machines.'),
  'Pier lockers': tale(
    'pier',
    'A queue of suitcases',
    'The ferry changes its baggage policy. Jo has a wall of empty lockers and a queue that stretches down the pier.',
  ),
  'Harbor index fund': tale(
    'market',
    'A slice of the whole bay',
    'The local exchange is opening its fund to small investors. Instead of picking one shop, you can own a little of many.',
  ),
  'Solar cooperative': tale(
    'village',
    'A roof full of sunshine',
    'The school has panels to install and one membership left to sell. The power company will buy the surplus.',
  ),
  'Kayak rentals': tale(
    'pier',
    'Paddles for sale',
    'The kayak instructor is leaving for racing season. The boats come with a booking book already half full.',
  ),
  'Ferry dividends': tale(
    'sunset',
    'The island vote',
    'Islanders have voted to keep the evening ferry. The operator is selling shares to cover the extra sailings.',
  ),
  'Garden flat': tale(
    'village',
    'A spare key under the pot',
    'Nell shows you a garden flat before the public viewing. A nurse has already asked about a year-long lease.',
  ),
  'Photo booth': tale(
    'market',
    'Four photos for a coin',
    'The boardwalk photographer is retiring. His booth still has a line of couples waiting for a strip of photos.',
  ),
  'Parking spaces': tale(
    'pier',
    'The first train is full',
    'Commuters are leaving cars on side streets. The garage next to the station has a few spaces for sale.',
  ),
  'Station kiosk': tale(
    'market',
    'Coffee before sunrise',
    'Inez wants to run a breakfast counter at the station. She needs someone to buy the kiosk and rent it to her.',
  ),
  Boathouse: tale(
    'pier',
    'The rowing club calls',
    'The rowing club has outgrown its shed. Buy the boathouse next door and the team will rent it from you.',
  ),
  'Market hall': tale(
    'market',
    'A hundred little counters',
    'A family is selling the covered market. The stallholders want a landlord who will keep the doors open through winter.',
  ),
  'Old town duplex': tale(
    'village',
    'Two front doors',
    'Both families in a brick duplex want to stay. The owner is moving to the islands and needs a buyer this week.',
  ),
  'Coffee roastery': tale(
    'market',
    'The smell of the morning',
    'Two cafés just signed a supply deal with a roaster. The founder wants to sell while the order book looks good.',
  ),
  'Tidal energy trust': tale(
    'sunset',
    'Power at high tide',
    'The first turbines are turning beneath the channel. The trust is selling shares to pay for the next set.',
  ),
  'Waterfront loft': tale(
    'sunset',
    'Windows over the water',
    'A photographer is leaving her loft to work abroad. She has lined up a tenant, but the mortgage is substantial.',
  ),
  'Bike share network': tale(
    'village',
    'A new cycle lane',
    'The waterfront route opens on Monday. A retiring operator offers you the bikes, docks and maintenance contracts.',
  ),
  'Fish market stalls': tale(
    'market',
    'The dawn catch',
    'Fishmongers are queuing for refrigerated stalls. Four leases come with the building, along with the repair bills.',
  ),
  'Harbor ferry line': tale(
    'pier',
    'The captain’s last crossing',
    'After thirty years the captain is ready for shore. The crew will stay if you can buy the route and the boat.',
  ),
  'Canal cottages': tale(
    'village',
    'A lane of blue doors',
    'A builder has finished a row of cottages beside the canal. The hospital wants to rent the lot for its staff.',
  ),
  'Bakery block': tale(
    'market',
    'Flour on the floorboards',
    'The new bakery has turned a quiet corner into a busy one. Three shops on the block are up for sale together.',
  ),
  'Offshore wind farm': tale(
    'shipyard',
    'A wind farm changes hands',
    'The grid has signed a long supply agreement. The builder wants to sell the operating business to start the next farm.',
  ),
  'Reef ferry fleet': tale(
    'club',
    'Five islands, one ticket',
    'Rival ferry captains want to run a single timetable. They need an owner to bring the whole fleet under one roof.',
  ),
  'Cold storage network': tale(
    'shipyard',
    'The frozen corridor',
    'A seafood exporter wants your cold rooms at every port. Buy the regional network and take on its power bill.',
  ),
  'Island air service': tale(
    'sunset',
    'The runway reopens',
    'The island airport is taking flights again. A regional airline is selling its routes and aircraft as a single business.',
  ),
  'Drydock works': tale(
    'shipyard',
    'A yard big enough',
    'The port has one drydock large enough for the new ferries. The owner is retiring with two years of repairs booked.',
  ),
  'Marine cable company': tale(
    'club',
    'A line across the strait',
    'Three island councils have signed up for faster internet. The contractor needs an owner for the undersea network.',
  ),
  'Clifftop lodge': tale(
    'sunset',
    'Rooms above the clouds',
    'A travel magazine put the lodge on its cover. The owners will sell before the first winter bills arrive.',
  ),
  'City tram trust': tale(
    'club',
    'The midnight tram',
    'The city wants a late service from the docks. The tram trust is opening a round of funding to Club members.',
  ),
  'Shipyard studios': tale(
    'shipyard',
    'From ship hulls to film sets',
    'A director wants to turn the old sheds into soundstages. The project needs a landlord willing to finance the conversion.',
  ),
  'Marina hotel': tale(
    'club',
    'The hotel at Pier Nine',
    'The lobby is full for the first time in years. An operator wants a long lease if you buy the waterfront hotel.',
  ),
  'Freight terminal': tale(
    'shipyard',
    'A bid for the east pier',
    'The city is selling the terminal used by its biggest freight carriers. A tenant has signed, but you must pay for the whole site in cash.',
  ),
  'Estuary rail fund': tale(
    'club',
    'A rail line after dark',
    'The last gap in the estuary route is closing. A transport fund gives members a share of future freight income.',
  ),
}

type Buyer = { name: string; motive: string; closing: string }
export const owners: Record<string, Buyer> = {
  'Salt marsh plot': {
    name: 'The nature trust', motive: 'A bird sanctuary needs your strip of marsh before nesting season.',
    closing: 'A ranger takes down the fence. The first birds return before dusk.',
  },
  'North pier land': {
    name: 'North Rail', motive: 'The freight line needs a new depot, and the board has approved a site purchase.',
    closing: 'A train whistle sounds as the surveyors put the first stakes in the ground.',
  },
  'Cedar apartments': {
    name: 'Cedar residents', motive: 'Eight families have pooled their savings to buy the block they live in.',
    closing: 'Each family carries a new key home from the meeting.',
  },
  'Dockyard rentals': {
    name: 'The dockworkers’ union', motive: 'The union wants twelve homes close enough for the dawn shift.',
    closing: 'Workers meet in the courtyard to plan the first round of repairs.',
  },
  'Slipway workshop': {
    name: 'Dara, a boatbuilder', motive: 'Dara needs a riverside workshop in time to build the next racing skiff.',
    closing: 'By morning the white outline of a boat is chalked on the floor.',
  },
  'Garden flat': {
    name: 'Rae, the tenant',
    motive:
      'After three summers planting tomatoes, Rae wants to own the garden as well as the front door.',
    closing: 'Rae takes the keys and sends you home with a basket of tomatoes.',
  },
  'Parking spaces': {
    name: 'Central Taxi Co.',
    motive:
      'Drivers need a base between airport runs. Your spaces would put them a block from the trains.',
    closing: 'The first yellow cab pulls in before the new signs go up.',
  },
  'Station kiosk': {
    name: 'Inez, the baker',
    motive:
      'Morning coffee has paid for a second oven. Inez is ready to stop renting and buy the counter outright.',
    closing: 'Inez signs the papers and slides a warm pastry across the counter.',
  },
  Boathouse: {
    name: 'North Bay Rowing',
    motive: 'The junior team has won a grant. Their coach wants a permanent home for the boats.',
    closing: 'The juniors paint their club colours on the doors that afternoon.',
  },
  'Market hall': {
    name: 'The stallholders’ co-op',
    motive:
      'The vendors have pooled their savings. Owning the roof would let them set their own rents.',
    closing: 'The vendors take down the rent notice and pin up their first meeting agenda.',
  },
  'Old town duplex': {
    name: 'The Chen family',
    motive:
      'Two generations want to live one staircase apart. Both households have signed the same offer.',
    closing: 'Two moving vans arrive together. The family sets one long table in the garden.',
  },
  'Waterfront loft': {
    name: 'Lina, an architect',
    motive:
      'Lina has been sketching your windows from the ferry. Her studio needs a home before the next commission starts.',
    closing: 'Lina sets her drawing board beside the windows she used to sketch.',
  },
  'Fish market stalls': {
    name: 'Blue Fin Fisheries',
    motive:
      'The fleet has won a restaurant contract. They want to take the catch straight from their boats to their own counters.',
    closing: 'The crew unloads the first catch at its own door just before sunrise.',
  },
  'Canal cottages': {
    name: 'Cedar Hospital',
    motive:
      'The night team needs homes close enough to walk to work. The board has approved a bid for every cottage.',
    closing: 'The first night nurse walks home in seven minutes instead of catching two buses.',
  },
  'Bakery block': {
    name: 'Rose Street Foods',
    motive:
      'A bakery wants to link the shops with a shared kitchen. Your block is the last piece of the plan.',
    closing: 'The builders mark out the new kitchen. The bakery stays open next door.',
  },
  'Clifftop lodge': {
    name: 'Cloudline Retreats',
    motive:
      'A hiking company has sold out its next season. It wants the lodge for its guides and guests.',
    closing: 'The guides hang trail maps where the old booking desk used to be.',
  },
  'Shipyard studios': {
    name: 'Lantern Pictures',
    motive:
      'A film series just got a second season. The producers want to own the sets rather than move again.',
    closing: 'The crew cancels the moving trucks and starts work on the next set.',
  },
  'Marina hotel': {
    name: 'The Coral Group',
    motive: 'A hotelier wants a flagship by the water and has made you a bid before the regatta.',
    closing: 'The new sign is lit just as the first racing yacht comes in.',
  },
  'Freight terminal': {
    name: 'Eastbound Cargo',
    motive:
      'Container traffic has doubled on the east pier. The carrier wants to control its own unloading times.',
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
