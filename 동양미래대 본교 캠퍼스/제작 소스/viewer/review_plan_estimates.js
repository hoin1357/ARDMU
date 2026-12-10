import {createHall1MapReview} from './review_hall1_map.js';
import {addH3Review104} from './review_h3_104.js';
import {createHall1Review} from './review_hall1.js';
import {addH3ReviewDetails} from './review_h3_estimates.js';

// This runs in both the walking view and the native floor GLB exporter.
export function addPlanReviewEstimates(T,level) {
  if(level.plan.id==='3h-1f'){addH3ReviewDetails(T,level);addH3Review104(T,level);}
  if(['1h-1f','1h-4f'].includes(level.plan.id)) level.group.add(createHall1Review(T,level.plan.id));
  if(level.plan.id==='1h-4f') {
    const relief=createHall1MapReview(T,level.drawing);
    if(relief)level.group.add(relief);
  }
}
