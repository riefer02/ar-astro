/**
 * Published commercial terms. One place, because these numbers appear in the
 * page copy, the Markdown mirror, and the schema.org `Offer`.
 *
 * $150,000 a year at 1,400 billable hours is $107/hour. The floor is set above
 * that so a normal year clears the target without a full-time billable load.
 */
export const RATE_FLOOR_USD = 110;
export const PROJECT_FLOOR_USD = 5000;

export const seeks = [
  {
    "@type": "Demand" as const,
    name: "Contract or freelance software engineering work, 15 to 30 hours per week, remote",
  },
  {
    "@type": "Demand" as const,
    name: "Senior software engineering role, fully remote in the United States or hybrid in Austin, Texas at one or two days a week",
  },
];

export const makesOffer = {
  "@type": "Offer" as const,
  name: "Software engineering consulting",
  priceSpecification: {
    "@type": "UnitPriceSpecification" as const,
    // A floor, not a rate. minPrice is the correct property; `price` would
    // assert that every engagement costs exactly this.
    minPrice: RATE_FLOOR_USD,
    priceCurrency: "USD",
    unitCode: "HUR",
  },
  availability: "https://schema.org/InStock",
  areaServed: "US",
};
