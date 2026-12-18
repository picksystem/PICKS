import { Theme } from '@mui/material/styles';
import { createAppStyles } from '@serviceops/theme';

export const getBaseStyles = (theme: Theme) => ({
  container: {
    padding: theme.spacing(2),
    minHeight: 400,
  } as Record<string, unknown>,
});

export default getBaseStyles;
