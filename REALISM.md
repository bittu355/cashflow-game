# Red Pill: what the numbers teach and where they stop

The game teaches the difference between cash, recurring income and net
worth. It is not a pricing model, credit assessment or retirement plan.
The lower-income calculator is hypothetical. A risk card from the Market
deck, by contrast, can actually reduce one payday. All amounts are fictional game dollars.

## Example: the three-bed house

Choose **Practice table** and open the three-bed house with $3,000.
Several cards have the same name. This one costs $20,500: an $8,000 down
payment and a $12,500 mortgage. The seller doesn't ask for $20,500 in
cash as well as the down payment.

### Why both +$485 and -$15 are right

The house pays $735 rent. At 2% per game month, mortgage interest costs
$250. That leaves **+$485 from the house**. Ana has $3,000, so she needs
another $5,000 to close. Bank credit costs 10% per game month, or $500.
The two moves together change cashflow by **$735 - $250 - $500 = -$15**.
That is a change, not another bill. Her household still has a surplus.

| Ana's position | Cash | New bank debt | New mortgage | Household cashflow/month |
| --- | ---: | ---: | ---: | ---: |
| Open the offer or pass immediately | $3,000 | $0 | $0 | $1,630 |
| Borrow, even if she then passes | $8,000 | $5,000 | $0 | $1,130 |
| Borrow and buy | $0 | $5,000 | $12,500 | $1,615 |

In **Finances**, compare **Last move only** ($1,615 minus $1,130) with
**Whole decision** ($1,615 minus $1,630). Try **Check the books**:

- **Income:** rent rises by $735 a month, starting next payday.
- **Expenses:** add $250 mortgage interest and $500 bank interest each
  month. Neither payment reduces the amount owed.
- **Assets:** add the $20,500 house at cost. Cash is down $3,000 overall:
  $5,000 borrowed less $8,000 paid.
- **Liabilities:** add the $12,500 mortgage and $5,000 bank credit.

Assets and liabilities both rise by $17,500. Net worth does not change.
The progress bar rises from $0 of $2,820 to $735 of $3,619, but without the
job each month gets **worse**: from $2,820 short to $2,884 short. The bank
loan costs more than the house brings in, and the profit is now taxed.

### Debt is a bridge, not a verdict

The -$15 lasts only while the $5,000 loan does. Repay it and the house adds
its full +$485. In 1,000 simulated two-player games per strategy, against
the standard bot:

| Strategy | Games won | Bankruptcies per 100 games |
| --- | ---: | ---: |
| Standard bot | 48% | 0.7 |
| Never borrows for a deal | 34% | 0.6 |
| Borrows for every deal, repays quickly | 47% | 3.6 |
| Borrows for every deal, never repays | 37% | 7.2 |

So the rules reward borrowing with a plan to repay, and punish letting debt
sit. One bot's results are not proof of what people will do or learn.

Replay with $4,000. A $4,000 loan leaves **+$85/month and $0 cash**.
With $15,000, buying without bank credit leaves **+$485/month and $7,000
cash**. What could cover a repair before payday in each case?

### A $50 fee difference

In **A referral for Ben**, Ben has $4,200. In each row he borrows the
smallest amount that covers the down payment plus the proposed fee.

| Ana receives once | Ben needs today | Shortfall | Bank loan | Cash left | Monthly change |
| ---: | ---: | ---: | ---: | ---: | ---: |
| $250 | $8,250 | $4,050 | $5,000 | $950 | -$15 |
| $200 | $8,200 | $4,000 | $4,000 | $0 | +$85 |

The bank lends in $1,000 steps. The **smaller loan** saves $100 a month.
The fee itself changes each player's net worth once. If Ben has already
borrowed $5,000, negotiating $200 instead leaves $1,000 cash but still
costs him $15 a month overall. The fee change doesn't repay the bank.

Try **Suggest a lower fee**, enter `200` and compare both fees. To send
that counter, Ben must first cover the full $8,200. Borrow $4,000, send
the counter and let Ana decide. If she declines, nobody buys or earns a
fee. Ben keeps $8,200 cash and the $4,000 loan costs $400 each payday.

### A different use for the cash

In **Buy or repay?**, $1,500 cash buys $1,200 of vending machines,
leaving $300 and adding $75 per month. Clearing $1,000 of existing bank
credit instead leaves $500 and saves $100 per month. Keeping all $1,500
changes monthly cashflow by $0. What would make the reserve important?

### What if rent or prices fall?

The house examples here isolate the property unless stated otherwise.
With the extra $5,000 bank loan, half rent leaves $367 after rounding.
Subtract both interest charges: $367 - $250 - $500 = **-$383** for that
payday. With no rent the change is **-$750**. Trying these scenarios
does not trigger a Market event.

| Question | Game answer | What a real decision also needs |
| --- | --- | --- |
| Can I close? | With $8,270, you have $270 left. | Purchase costs, inspection, insurance, taxes, repairs and a cash reserve. |
| What is the cash return? | $485 / $8,000 = 6.1% per payday. You recover the cash outlay on payday 17 at this rate. | Actual occupancy, operating costs, debt payments, taxes, time value of money and eventual sale proceeds. |
| What if a risk card hits rent? | If this is your only property, lose $368 of rent and keep just $117 after interest. Protection costs $184 before the outcome is known. | The probability, duration, protection terms and impact on other units can all vary. |
| What if the unit sits empty? | In the calculator, zero rent minus $250 interest = -$250 for that month. | How long to find a tenant, turnover costs, legal delays and other bills that continue. |
| What if I borrow the down payment? | $8,000 in bank credit costs $800 per payday. The $485 net rent leaves you **$315 worse off** each month. The bank debt survives a sale. | Loan approval, collateral, principal payments and a plan for periods of lost rent. |
| What if prices fall? | Bought at index 100, sold at 89 to a buyer offering 6% over market: $19,340 less $387 in costs and $12,500 mortgage leaves $6,453. That is a **$1,547 loss** on the down payment. | A local appraisal, a willing buyer, actual loan payoff, commissions, taxes and the possibility of owing more than the property is worth. |

Sale proceeds are cash, not profit. The gain or loss **on sale** excludes
past rent, interest and any one-time referral fee. Clearing the mortgage
at closing does not pay off separate bank credit.

### Why an offer above market can still lose money

Buy the two-bed condo at index 100 for $7,700, putting down $2,700 and
borrowing $5,000. At index 89, the market price is $6,853. A buyer
offering 6% above that pays $7,264. After a $145 fee and the loan payoff,
you receive **$2,119 in cash** but lose **$581**. At index 100 the same
premium would return $2,999, a gain of only $299. The game rounds the
market value, offer and fee separately. If the buyer rejects a counter,
you have to wait for another Market card unless you are short of cash.

It is even possible to owe cash at closing. Buy the twelve-unit apartments for
$53,000 at index 122, including a $42,000 mortgage. At index 78, even a
6% premium gives only $35,918. After $718 in costs you need another
$6,800 to clear the mortgage. The game will not let you close without it.

### Selling only part of a position

Buy ten MKT units at $42 and five at $58. Sell eleven at $50. The sale
brings in $550, but the oldest eleven units cost $478, so the gain is
**$72**. The four remaining units cost $232 and pay $8 per month in total.
The statement uses that cost, not the $200 they would fetch at the last
quote. A split alone changes neither total cost nor total dividends.

## After the job: what the rules reward

Ana earns $4,125 a month from investments after interest. Quitting ends her
$5,400 salary and $950 of payroll tax, and starts $413 of tax on profits.
Her household still costs $2,820. That leaves **$892 a month**, paid as
$10,704 at each year end. If her car wash paid half, she would keep $305. If
it paid nothing she would lose $282 a month.

Two businesses look alike until sales fall by a tenth:

| Each month | Courier depot | Climbing gym |
| --- | ---: | ---: |
| Down payment | $24,000 | $20,000 |
| Sales | $32,000 | $13,000 |
| Costs, with a manager | $30,000 | $11,250 |
| Loan interest | $500 | $450 |
| **Left before tax** | **$1,500** | **$1,300** |
| **After a 10% fall in sales** | **-$200** | **$562** |

In 1,000 simulated two-player games per strategy, against the standard bot:

| Change to the standard bot | Games won |
| --- | ---: |
| None | 48% |
| Never buys a business outside | 8% |
| Quits at the first chance, however thin | 43% |
| Waits for $1,200 a month | 44% |
| Waits for $2,500 a month | 35% |
| Always runs a business in person | 48% |
| Never runs one in person | 46% |

So the rules reward leaving with some room but not waiting for certainty,
and living off a portfolio alone is rarely enough for a dream. These are
bots. They do not show what people will do or learn.

## First train: a temporary opportunity

In the practice story, the early permit costs $80 and each extra cup
contributes $2 after supplies. Forty cups cover **only the permit**, not
the $1,800 kiosk. At six extra cups a morning, ten mornings would add
$40 after the permit. Four mornings instead leave a $32 loss on early
trade. The kiosk's regular $105 monthly payout is a separate amount.

Replay and check site access before assuming the same plan works. What
could the player do with the machines they already own? In a match,
the timetable does not change payouts. The shift, spending and partnership
exercises also have their own assumptions. **Leaving the job** uses match
rules for the tax, the bills and both businesses.

## Main differences, in order of impact on strategy

| Area | Current rule | Missing risk or decision |
| --- | --- | --- |
| Returns | The 74 city deal cards include zero-income land, a renovation that initially loses money and startups that can fail. The 12 businesses outside pay back their down payment in one to three years of ordinary trade. | Returns are accelerated for play. They are not market benchmarks. |
| Borrowing | The bank limit is three salaries rounded up to $1,000, or $8,000 to $28,000. Monthly interest is 10% on bank credit, 6% on cards, 4% on store credit, 3% on consumer loans, 2% on vehicle, student and investment debt and 1% on the home mortgage. | Interest does not reduce principal. Only bank credit allows partial payments. No underwriting, refinancing or variable rates. |
| Liquidity | A matching bid is needed to sell property or a business. Securities sell only when their share card comes up, and only its drawer can buy. Deposits can be redeemed at face value. | Buyers close immediately. No inspection delays, financing failures, spread or order book. |
| Markets | The four-round index draws 78, 89, 100, 111 or 122 and moves the price of property and the sales of every business outside the Loop. News moves one sector at a time by 10% to 25%, up to 30% in total. Each share card draws its own quote, influenced by the index. | Sector changes stay until other news reverses them. No price impact from player orders or changing cost of credit. |
| Property | Restoration takes two paydays with interest due. A repair bill or storm can cost cash or destroy a small property. Falling prices can put a loan underwater. | No sustained vacancy, management costs, property taxes, reserve accounts or foreclosure process. |
| Businesses | Startups fail one time in four. Outside, each business has sales, costs, a manager and a loan. Costs move half as far as sales. Owners can do the manager's job for the pay, at the price of time and the risk of illness. | No inventory, staffing decisions, pricing or working capital. Deals inside the Loop still pay without any of this. |
| Securities | Stocks, a fund and gold trade in units. Buys and partial sales affect dividends and realised gains. Splits preserve value; consolidation pays fractional units in cash per lot. | No changing dividend policy, automatic reinvestment, fund fees, pensions or retirement accounts. |
| Market Lab | Calls, puts, straddles and shorts settle once at the next share card. Losses are limited to the initial outlay. The short has a $75 fee and collateral based on the highest possible quote. | Real short losses can exceed the deposit. No margin calls, volatility pricing, early exercise or tax treatment for property swaps. |
| Household | Childcare varies by job, up to three children. Spending can create lasting debt. Being laid off costs one month of total expenses and two turns. Household bills and debts follow you when you quit. | No career progression, dual incomes, prolonged unemployment, housing choices or long-term healthcare. |
| Tax and time | A fixed payroll tax stops with the salary. Outside, 10% is due on what investments make after interest, and money arrives twelve months at a time. Passing a payday or year end advances that player's finances, not everyone's calendar. | No progressive taxes, capital gains tax, deductions, depreciation, inflation or wage growth. |
| Protection | A risk card selects an earning investment, exposing its category to a 50% chance of losing half one payday's income. Protection costs half that potential loss rounded up. Deposits are excluded. | No ongoing premiums, deductibles, exclusions, prolonged disruptions or claims process. |
| Distress | While cash is negative, the bank takes back an investment for 50% of its cash cost unless a buyer pays more. With nothing left to sell, bankruptcy writes off the unpaid balance and half of the bank, vehicle, card, store and consumer debts and costs three turns. A player whose cashflow is still not positive leaves the game. | The sale floor and the write-off are game rules, not legal rights. No credit files, penalties or court proceedings. |
| Accounting | The balance sheet uses purchase prices. Assets are cash and investments; the home and car are left out, but their loans are liabilities. Sale gains and losses affect net worth at closing. History shows the last 100 activity entries and up to 40 balance samples per player. | No full fair-value statement, permanent journal, historical statements or cashflow statement by activity. |
| Financial freedom | Quit when investments would cover the household, their own loans and the tax on their profits, with the bank repaid. Income can fall afterwards, a year end can cost money and going back to work is possible. A dream needs its price and its monthly cost. | One good month is enough to quit, with no reserve required. No healthcare, pension or insurance to replace what the job provided. |
| Competition | Players sell into each other's share cards and buyer offers, negotiate referral fees and race to the one business of each kind. | No competing auction bids, co-owned businesses or joint financing. Bot results do not establish human fairness. |

## How to test whether players learned

Compare standard review with Work it out using 10 to 20 newcomers and a
few regulars. With consent, take notes before play, after three short
sessions and a week later. Change the numbers and the sign of the result.
Ask before revealing any answers. Suggested pilot targets, not results:

- Four in five explain both interest charges, the direction of the change
  and cash left on an unfamiliar deal.
- Three in four distinguish borrowing from income and proceeds from
  profit, and give a reason for their choice or a credible alternative.
- In First train, listen for a need before showing the listings. Can the
  player name a fact that would rule out their idea? For the power cuts,
  ask for a service, a paying customer and a reason the plan might fail.
- Compare median standard decision time with the previous game, aiming
  for no more than a 10% increase. Time optional practice separately.

A player can explain a risk and still take it. Neither winning nor passing
more often proves learning. Check comprehension before turning practice
stories into shared match rules.

## Further match experiments, not implemented

1. **Measure human play.** Compare professions, dream choices, first-player
   advantage and time spent in each phase. Test whether players can explain
   the difference between cash received and profit after their first sale.
2. **Test resilience.** Compare principal payments and operating reserves
   over several weak months. Track worst cash balance and concentration
   without adding new decisions to every ordinary turn.
3. **Test shared ownership.** Prototype bids and joint ventures with clear
   contributions, income splits, deadlines and exit rules.

## Further reading

These are general educational references, not sources for the fictional
rates in the game. Loan and tax rules vary by location.

- [CFPB: how mortgage principal, interest and amortization work](https://www.consumerfinance.gov/ask-cfpb/how-does-paying-down-a-mortgage-work-en-1943/)
- [CFPB: principal and interest versus the full payment](https://www.consumerfinance.gov/ask-cfpb/on-a-mortgage-whats-the-difference-between-my-principal-and-interest-payment-and-my-total-monthly-payment-en-1941/)
- [Investor.gov: investment risk, volatility and inflation](https://www.investor.gov/introduction-investing/investing-basics/what-risk)
- [Investor.gov: fees, diversification and liquidity](https://www.investor.gov/introduction-investing/investing-basics/investment-products)
