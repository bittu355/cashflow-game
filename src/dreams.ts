// A dream has a price, paid in three stages, and a monthly cost that lasts.
export const dreams = [
  {
    id: 'parents', name: 'Your parents, retired', price: 170000, monthly: 2200,
    why: 'They worked so you could choose. Now it is their turn to stop.',
    stages: ['Pay off their mortgage', 'Fix their house and garden', 'Top up their pension for life'],
    ending: 'Your father puts the alarm clock in a drawer. Your mother asks what day it is, then laughs because it doesn’t matter.',
  },
  {
    id: 'world', name: 'A year around the world', price: 160000, monthly: 2000,
    why: 'Forty countries, one van and nobody asking when you will be back.',
    stages: ['Buy and kit out the van', 'Pay the bills back home', 'Pay for fuel, food and ferries'],
    ending: 'On the first morning your family wakes up in the van, in a valley none of you can pronounce. There is no signal. Nobody reaches for their phone.',
  },
  {
    id: 'house', name: 'The house you drew as a kid', price: 300000, monthly: 900,
    why: 'Round window, red door and a tree big enough for a rope swing.',
    stages: ['Buy the plot with the big tree', 'Build the walls and the roof', 'Fit the round window and red door'],
    ending: 'You still have the drawing you made as a kid. It goes on the fridge, next to a window that is exactly where you put it when you were six.',
  },
  {
    id: 'music', name: 'A free music school', price: 210000, monthly: 1800,
    why: 'Every kid on the street gets an instrument. Nobody gets a bill.',
    stages: ['Lease the old cinema', 'Buy the pianos and the drums', 'Hire the teachers'],
    ending: 'On the first day a shy girl from your street plays four notes and stops. The room waits. She plays them again, louder, and does not stop.',
  },
  {
    id: 'film', name: 'Your own film', price: 250000, monthly: 1100,
    why: 'You have been telling this story at dinner for ten years.',
    stages: ['Pay for the script and the cast', 'Pay the crew for six weeks', 'Edit it and book the cinema'],
    ending: 'Opening night. The lights go down on your film. In the third row someone laughs in exactly the right place, and you finally breathe out.',
  },
  {
    id: 'farm', name: 'A rescue farm', price: 190000, monthly: 2000,
    why: 'Somewhere for the old, the slow and the unwanted to lie in the sun.',
    stages: ['Buy the farm', 'Build the barn and the clinic', 'Hire a vet and fill the feed store'],
    ending: 'The first animal to arrive is a blind donkey called Kevin. He walks the fence once, finds the sunny corner and lies down.',
  },
  {
    id: 'forest', name: 'A forest that stays', price: 270000, monthly: 700,
    why: 'Bare hills today. Birdsong for people you will never meet.',
    stages: ['Buy the bare hills', 'Plant ninety thousand trees', 'Hire rangers to protect it'],
    ending: 'The trees are in. You will be old before they give any shade. You sit down on the bare hill anyway, and listen to where the birds will be.',
  },
  {
    id: 'scholars', name: 'Scholarships for your old school', price: 230000, monthly: 1400,
    why: 'Someone in the back row is cleverer than their postcode.',
    stages: ['Set up the scholarship fund', 'Pay for the first ten students', 'Pay for every class after them'],
    ending: 'A girl from your old school opens a letter: her college fees are paid in full. She reads it three times at the bus stop, misses the bus and walks home grinning.',
  },
] as const
export const stages = 3
