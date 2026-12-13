// Data-driven test with correlation.
//  - Test data from CSV, loaded ONCE and shared between VUs (SharedArray)
//  - Each iteration takes the next customer profile (unique data per iteration)
//  - setup() logs in once and passes the extracted token to all VUs (correlation)
//  - Checks depend on the data: the server must respect each customer's preferences
//
//   k6 run tests/data-driven.test.js

import { group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';
import { authHeaders } from '../lib/config.js';
import { login, recommendPizza, ratePizza } from '../lib/api.js';
import { baseThresholds, endpointThresholds, SUMMARY_TREND_STATS } from '../lib/thresholds.js';
import { buildSummary } from '../lib/summary.js';

const customers = new SharedArray('customers', () =>
  papaparse.parse(open('../data/customers.csv'), {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  }).data
);

export const options = {
  stages: [
    { duration: '20s', target: 5 },
    { duration: '1m', target: 5 },
    { duration: '10s', target: 0 },
  ],
  summaryTrendStats: SUMMARY_TREND_STATS,
  thresholds: {
    ...baseThresholds(),
    ...endpointThresholds(['pizza', 'ratings']),
  },
  tags: { test_type: 'data-driven' },
};

export function setup() {
  return { token: login() };
}

export default function (data) {
  const headers = authHeaders(data.token);

  // Round-robin over the data set: every next iteration of the whole test gets the next row.
  const c = customers[exec.scenario.iterationInTest % customers.length];
  // CSV has no arrays, so lists are stored as "A|B".
  const excluded = c.excludedIngredients ? String(c.excludedIngredients).split('|') : [];

  let pizzaId;
  group('01 recommend pizza', () => {
    pizzaId = recommendPizza(
      {
        maxCaloriesPerSlice: c.maxCaloriesPerSlice,
        mustBeVegetarian: c.mustBeVegetarian,
        excludedIngredients: excluded,
        minNumberOfToppings: c.minNumberOfToppings,
        maxNumberOfToppings: c.maxNumberOfToppings,
      },
      headers
    ).pizzaId;
  });
  sleep(1);

  group('02 rate pizza', () => {
    if (pizzaId) ratePizza(pizzaId, c.stars, headers);
  });
  sleep(2);
}

export function handleSummary(data) {
  return buildSummary(data, 'data-driven');
}
