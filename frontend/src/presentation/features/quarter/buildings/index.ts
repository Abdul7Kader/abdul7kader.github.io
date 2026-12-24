import type { BuildingType } from '#shared/contracts/resume.ts';
import type { QuarterBuilding } from './building.ts';
import { drivingSchool } from './driving-school.ts';
import { refinery } from './refinery.ts';
import { restaurant } from './restaurant.ts';
import { shop } from './shop.ts';
import { stadium } from './stadium.ts';
import { studio } from './studio.ts';

export const QUARTER_BUILDINGS: Record<BuildingType, QuarterBuilding> = {
    shop,
    studio,
    refinery,
    stadium,
    restaurant,
    drivingschool: drivingSchool
};
