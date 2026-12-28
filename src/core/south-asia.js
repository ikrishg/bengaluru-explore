/** Where auto rickshaws drive. Apart from country.js, as the folder of a city may use it: that is read before the city is known */
export const isSouthAsia = (country = 'IN') => ['IN', 'PK', 'BD', 'LK', 'NP'].includes(country);
