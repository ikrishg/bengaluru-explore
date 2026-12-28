import { CITY } from './city.js';

/* What the 3D view needs of the city. Apart from the rest, so the planner does not wait for models */
const files = import.meta.glob('../../cities/*/scene.js');

export const CITY_SCENE = (await files[`../../cities/${CITY.id}/scene.js`]()).default;
