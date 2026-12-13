// API client: one function per endpoint.
// Each call is tagged with `name` (per-endpoint metrics and thresholds)
// and validated with checks, so test files only describe the user journey.

import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, authHeaders } from './config.js';

export function getHomePage() {
  const res = http.get(BASE_URL, { tags: { name: 'home' } });
  check(res, {
    'home: status 200': (r) => r.status === 200,
    'home: contains QuickPizza': (r) => r.body.includes('QuickPizza'),
  });
  return res;
}

export function getQuotes() {
  const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
  check(res, {
    'quotes: status 200': (r) => r.status === 200,
    'quotes: non-empty list': (r) => (r.json('quotes') || []).length > 0,
  });
  return res;
}

export function getTools(headers = authHeaders()) {
  const res = http.get(`${BASE_URL}/api/tools`, { headers, tags: { name: 'tools' } });
  check(res, {
    'tools: status 200': (r) => r.status === 200,
    'tools: contains Knife': (r) => (r.json('tools') || []).includes('Knife'),
  });
  return res;
}

const DEFAULT_PREFERENCES = {
  maxCaloriesPerSlice: 1000,
  mustBeVegetarian: false,
  excludedIngredients: [],
  excludedTools: [],
  minNumberOfToppings: 2,
  maxNumberOfToppings: 5,
};

// Returns { res, pizzaId } so the next step can be correlated with this response.
export function recommendPizza(preferences = {}, headers = authHeaders()) {
  const body = { ...DEFAULT_PREFERENCES, ...preferences };
  const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(body), {
    headers,
    tags: { name: 'pizza' },
  });

  const excluded = body.excludedIngredients;
  check(res, {
    'pizza: status 200': (r) => r.status === 200,
    'pizza: vegetarian when requested': (r) => !body.mustBeVegetarian || r.json('vegetarian') === true,
    'pizza: no excluded ingredients': (r) => {
      const names = (r.json('pizza.ingredients') || []).map((i) => i.name);
      return excluded.every((e) => !names.includes(e));
    },
  });

  return { res, pizzaId: res.status === 200 ? res.json('pizza.id') : undefined };
}

export function ratePizza(pizzaId, stars, headers = authHeaders()) {
  const res = http.post(`${BASE_URL}/api/ratings`, JSON.stringify({ pizza_id: pizzaId, stars }), {
    headers,
    tags: { name: 'ratings' },
  });
  check(res, {
    'ratings: status 201': (r) => r.status === 201,
    'ratings: stars saved': (r) => r.json('stars') === stars,
  });
  return res;
}

// Logs in and extracts the session token from the response (correlation).
export function login(username = 'default', password = '12345678') {
  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username, password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'login' } }
  );
  check(res, { 'login: status 200': (r) => r.status === 200 });

  const token = res.json('token');
  if (!token) {
    throw new Error(`Login failed: ${res.status} ${res.body}`);
  }
  return token;
}
