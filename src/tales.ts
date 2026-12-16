import type { Holding } from './listings.ts'

export type Scene = 'pier' | 'village' | 'market' | 'storm' | 'sunset' | 'club' | 'shipyard'
export type Story = { title: string; text: string; scene: Scene }

function tale(scene: Scene, title: string, text: string): Story {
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

// Decks are drawn by the engine, never by a component rendering a room snapshot.
export const payday = [
  tale(
    'pier',
    'First ferry, fresh pay',
    'The crew is still tying up when your bank pings. Bills have cleared. Two new listings are pinned to the ticket booth.',
  ),
  tale(
    'market',
    'The Friday envelope',
    'At the end of the shift you open your pay slip. The market manager slides two listings across the counter.',
  ),
  tale(
    'village',
    'Rent day on Cedar Lane',
    'A row of porch lights comes on as the bank settles the month. The cash left after bills is yours to save or invest.',
  ),
  tale(
    'sunset',
    'One last stop',
    'The bank closes in five minutes. Your pay is in, and a broker catches you on the steps with two offers.',
  ),
  tale(
    'pier',
    'A seat by the window',
    'Over breakfast you check what is left after bills. Across the table, a friend opens the business pages at two circled ads.',
  ),
]

export const community = [
  tale(
    'market',
    'The empty classroom',
    'The night school has eager students and no equipment. Buy the supplies and the school will pay you to teach two sessions.',
  ),
  tale(
    'pier',
    'A knot worth knowing',
    'Mira wants to teach dock work to new arrivals. Cover the room and ropes now, then collect two teaching fees.',
  ),
  tale(
    'village',
    'Lights in the library',
    'The library has space for a weekend money workshop. The city will pay for two lessons if you cover the setup.',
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

export const openHouses = [
  tale(
    'village',
    'Two keys on a ring',
    'Nell, the local agent, is walking the bay with two keys and no appointments left tomorrow. You can make one offer today.',
  ),
  tale(
    'market',
    'The Monday auction',
    'A retiring landlord is splitting up a small portfolio. Both lots are still available when the auctioneer calls your number.',
  ),
  tale(
    'sunset',
    'The ferry is leaving',
    'The owners are moving inland. Their agent will take one more signed offer before the evening crossing.',
  ),
]

export const payout = [
  tale(
    'club',
    'The lights stay on',
    'For once there is no employer on the statement. Your investments are paying the bills. Two proposals await your signature.',
  ),
  tale(
    'shipyard',
    'Midnight settlement',
    'The last ship clears the lock. Your accountant closes the month and lays out two bids for the next one.',
  ),
  tale(
    'club',
    'A table by the beacon',
    'The partners settle their accounts under the lighthouse beam. You have a seat at the table and two projects to consider.',
  ),
]

export const contracts = [
  tale(
    'shipyard',
    'An extra sailing',
    'A busy cruise line needs help moving supplies across the bay. Each type of investment you own brings a different contact to the job.',
  ),
  tale(
    'club',
    'The founders’ dinner',
    'The Club asks you to coordinate its annual dinner. More kinds of investments mean more suppliers you can introduce.',
  ),
  tale(
    'sunset',
    'A film crew arrives',
    'A director has one evening to film on the waterfront. The more industries you can introduce, the larger your location fee.',
  ),
  tale(
    'shipyard',
    'A week of shore leave',
    'A crew of engineers needs local partners. The port pays you for connecting them to different parts of the city.',
  ),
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
    'The city is selling the terminal used by its biggest freight carriers. A lease is signed, but the debt is just as real.',
  ),
  'Estuary rail fund': tale(
    'club',
    'A rail line after dark',
    'The last gap in the estuary route is closing. A transport fund gives members a share of future freight income.',
  ),
}

type Buyer = { name: string; motive: string; closing: string }
export const owners: Record<string, Buyer> = {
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
