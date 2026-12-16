import { Theme } from '@mui/material/styles';
import { createAppStyles } from '@serviceops/theme';
import { getWidgetSettingsStyles } from './WidgetSettings.styles.shared';

export const useStyles = createAppStyles((theme: Theme) => getWidgetSettingsStyles(theme), {
  admin: {
    title: {},
  },
});
