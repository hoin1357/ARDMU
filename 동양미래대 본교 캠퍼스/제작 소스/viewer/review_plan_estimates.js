import {buildHall1ParkingMarkC} from './review_h1_dense_c_v19_parking.js';
import {createH3RearPhotoB} from './photo_h3_corridor_b.js';
import {createLibraryPhotoA} from './photo_lib_onbit_a.js';
import {buildLibraryPhotoC} from './review_library_photo_c.js';
import {addLibraryDLoungePhotoD} from './photo_library_d_lounge.js';
import {createHall6StairPhotoB} from './photo_h6_stairs_b.js';
import {createHall6LobbyPhotoA} from './photo_h6_lobby_a.js';
import {createLibraryPhotoB} from './photo_lib_stair_bench_b.js';
import {buildPhotoPass as buildHall1GalleryA} from './photo_h1_gallery_a.js';
import {addHall1PhotoD} from './review_hall1_photo_d.js';
import {buildPhotoPass as buildHall1GalleryC} from './photo_h1_gallery_c.js';
import {createHall1PhotoE} from './review_hall1_photo_e.js';
import {createHall1MapReview} from './review_hall1_map.js';
import {createHall1V20RibSign} from './photo_h1_v20_rib_sign_b.js';
import {addH3Review104} from './review_h3_104.js';
import {addH3PhotoD} from './photo_h3_corridor_d.js';
import {addH4ClubPhotoD} from './photo_h4_6f_d.js';
import {addH4DenseB} from './review_h4_dense_b.js';
import {createHall4NorthB} from './photo_h4_north_b.js';
import {buildHall4PhotoC} from './review_h4_photo_c.js';
import {buildHall4DenseD} from './review_h4_dense_d.js';
import {createHall4LobbyPhotoA} from './photo_h4_lobby_a.js';
import {buildHall3PhotoC} from './review_h3_photo_c.js';
import {buildH3MiddleNotices} from './review_h3_middle_notices.js';
import {createH3TailPhotoA} from './photo_h3_tail_a.js';
import {createH3Seminar114PlaqueA} from './photo_h3_v23_seminar_114_a.js';
import {createHall1Review} from './review_hall1.js';
import {addH3ReviewDetails} from './review_h3_estimates.js';

// This runs in both the walking view and the native floor GLB exporter.
import {buildH4DenseE} from './review_h4_dense_e.js';

export function addPlanReviewEstimates(T,level) {
  const p5=buildHall1ParkingMarkC(T,level.drawing);if(p5)level.group.add(p5);
  if(level.plan.id==='4h-1f'){const north=buildH4DenseE(T,level.drawing);if(north)level.group.add(north);}
  addH4ClubPhotoD(T,level);
  if(level.plan.id==='4h-6f')level.group.add(addH4DenseB(T,level));
  if(level.plan.id==='4h-1f')level.group.add(createHall4NorthB(T,level));
  if(level.plan.id==='4h-1f'){const c=buildHall4PhotoC(T,level.drawing);if(c)level.group.add(c);}
  if(level.plan.id==='4h-1f'){const denseD=buildHall4DenseD(T,level.drawing);if(denseD)level.group.add(denseD);}
  if(level.plan.id==='4h-1f'){const a=createHall4LobbyPhotoA(T,level);if(a)level.group.add(a);}
  const libB=createLibraryPhotoB(T,level.drawing);
  if(libB)level.group.add(libB);
  if(level.plan.id==='3h-1f'){
    addH3ReviewDetails(T,level);addH3Review104(T,level);
    addH3PhotoD(T,level);
    const c=buildHall3PhotoC(T,level.drawing);if(c)level.group.add(c);
    const p=buildH3MiddleNotices(T,level.drawing);if(p)level.group.add(p);
    const a=createH3TailPhotoA(T,level);if(a)level.group.add(a);
    const plaque114=createH3Seminar114PlaqueA(T,level.drawing);if(plaque114)level.group.add(plaque114);
    const rear=createH3RearPhotoB(T,level);if(rear)level.group.add(rear);
  }
  if(['1h-1f','1h-4f'].includes(level.plan.id)) level.group.add(createHall1Review(T,level.plan.id));
  const gc=buildHall1GalleryC(T,level.plan.id,level.drawing);
  if(gc)level.group.add(gc);
  if(['1h-1f','1h-4f'].includes(level.plan.id)){
    const ga=buildHall1GalleryA(T,level.plan.id,level.drawing);
    if(ga)level.group.add(ga);
  }
  addHall1PhotoD(T,level);
  addLibraryDLoungePhotoD(T,level);
  if(level.plan.id==='lib-4f'){
    level.group.add(createLibraryPhotoA(T,level.plan.id,level.drawing));
    const lc=buildLibraryPhotoC(T,level.drawing);
    if(lc)level.group.add(lc);
  }
  if(level.plan.id==='6h-1f')level.group.add(createHall6StairPhotoB(T,level));
  const h6LobbyA=createHall6LobbyPhotoA(T,level);if(h6LobbyA)level.group.add(h6LobbyA);
  const e=createHall1PhotoE(T,level.drawing);
  if(e)level.group.add(e);
  if(level.plan.id==='1h-4f') {
    const relief=createHall1MapReview(T,level.drawing);
    if(relief)level.group.add(relief);
    const ribSign=createHall1V20RibSign(T,level.drawing);
    if(ribSign)level.group.add(ribSign);
  }
}
