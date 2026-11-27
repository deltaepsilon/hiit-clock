import type { SkinBundle } from '../contracts';
import { ClassicBuilder, ClassicSettings } from './manage-views';
import { ClassicBrowse, ClassicLanding, ClassicLogin, ClassicSupport } from './public-views';
import { ClassicDashboard, ClassicDetail, ClassicPlayer } from './timer-views';

export const classicSkin: SkinBundle = {
  id: 'classic',
  Landing: ClassicLanding,
  Browse: ClassicBrowse,
  Login: ClassicLogin,
  Dashboard: ClassicDashboard,
  Detail: ClassicDetail,
  Player: ClassicPlayer,
  Builder: ClassicBuilder,
  Settings: ClassicSettings,
  Support: ClassicSupport,
};
