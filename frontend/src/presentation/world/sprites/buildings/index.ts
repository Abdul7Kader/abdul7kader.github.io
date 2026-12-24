import type { BuildingStyle } from '../../config/layout.ts';
import { airport } from './airport.ts';
import { boathouse } from './boathouse.ts';
import type { BuildingSprite } from './building.ts';
import { career } from './career.ts';
import { construction } from './construction.ts';
import { finale } from './finale.ts';
import { lab } from './lab.ts';
import { school } from './school.ts';

export const BUILDINGS: Record<BuildingStyle, BuildingSprite> = { airport, school, career, lab, construction, boathouse, finale };
