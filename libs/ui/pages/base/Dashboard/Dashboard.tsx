import React from 'react';
import {
  Box,
  IconButton,
  Typography,
  Chip,
  Grid as MUIGrid,
  MenuItem,
  Menu,
} from '@mui/material';
import {
  MoreVert,
  KeyboardArrowDown,
} from '@mui/icons-material';
import {
  PageHeader,
  Card,
  Chip as DSChip,
  Grid,
  GridItem,
  Typography as DSTypography,
} from '../../../components';
import { useStyles } from './styles';

interface WidgetCardProps {
  title: string;
  total?: number;
  children: React.ReactNode;
}

const WidgetCard = ({ title, total, children }: WidgetCardProps) => {
  const { classes } = useStyles();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  return (
    <Card className={classes.widgetCard}>
      <Box className={classes.widgetHeader}>
        <DSTypography
          text={title}
          className={classes.widgetTitle}
          noWrap
        />
        <IconButton
          size='small'
          className={classes.widgetMenuButton}
          onClick={(e) => setAnchorEl(e.currentTarget)}
        >
          <MoreVert fontSize='small' />
        </IconButton>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem onClick={() => setAnchorEl(null)}>Refresh</MenuItem>
          <MenuItem onClick={() => setAnchorEl(null)}>Remove</MenuItem>
        </Menu>
      </Box>
      {total !== undefined && (
        <DSTypography text={`Total: ${total}`} className={classes.statTotal} />
      )}
      <Box className={classes.widgetCardContent}>{children}</Box>
    </Card>
  );
};

const EmptyWidget = () => {
  const { classes } = useStyles();

  return (
    <Box className={classes.emptyWidget}>
      <Box className={classes.emptyWidgetIcon}>
        <svg
          width='64'
          height='64'
          viewBox='0 0 64 64'
          fill='none'
          xmlns='http://www.w3.org/2000/svg'
        >
          <circle cx='32' cy='32' r='28' stroke='currentColor' strokeWidth='2' fill='none' opacity='0.3' />
          <circle cx='22' cy='24' r='6' stroke='currentColor' strokeWidth='2' fill='none' />
          <path d='M14 38c0-6 4-10 8-12' stroke='currentColor' strokeWidth='2' fill='none' strokeLinecap='round' />
          <circle cx='42' cy='24' r='6' stroke='currentColor' strokeWidth='2' fill='none' />
          <path d='M50 38c0-6-4-10-8-12' stroke='currentColor' strokeWidth='2' fill='none' strokeLinecap='round' />
          <text x='32' y='48' textAnchor='middle' fontSize='10' fill='currentColor' opacity='0.5'>zZ</text>
        </svg>
      </Box>
      <DSTypography text='No data to display' className={classes.emptyWidgetText} />
    </Box>
  );
};

const StatCircle = ({ value }: { value: number }) => {
  const { classes } = useStyles();
  return (
    <Box className={classes.statCircle}>
      {value}
    </Box>
  );
};

const StatCircleWithLabel = ({ value, label }: { value: number; label: string }) => {
  const { classes } = useStyles();
  return (
    <Box>
      <Box className={classes.statContainer}>
        <StatCircle value={value} />
      </Box>
      <Box className={classes.statLabelContainer}>
        <Box className={classes.statLabelDot} />
        <DSTypography text={label} className={classes.statLabelText} />
      </Box>
    </Box>
  );
};

const HorizontalBarChart = ({
  data,
  color = '#2563eb',
}: {
  data: { label: string; value: number; max?: number }[];
  color?: string;
}) => {
  const { classes } = useStyles();
  const maxValue = data[0]?.max || Math.max(...data.map((d) => d.value));

  return (
    <Box className={classes.barChartContainer}>
      {data.map((item) => {
        const width = (item.value / maxValue) * 100;
        return (
          <Box key={item.label} className={classes.barRow}>
            <DSTypography text={item.label} className={classes.barLabel} />
            <Box className={classes.barTrack}>
              <Box
                className={classes.barFill}
                sx={{
                  width: `${width}%`,
                  backgroundColor: color,
                }}
              />
            </Box>
            <DSTypography text={String(item.value)} className={classes.barValue} />
          </Box>
        );
      })}
    </Box>
  );
};

const Dashboard = () => {
  const { classes } = useStyles();

  const clientData = [
    { label: 'Knauf Metal Produ...', value: 25 },
    { label: 'Sydney Harbour Fe...', value: 22 },
    { label: 'Occare', value: 20 },
    { label: 'Housing Australia', value: 18 },
    { label: 'SG Fleet Australia...', value: 15 },
    { label: 'Vinta Investment...', value: 12 },
    { label: 'Rondo Building Se...', value: 10 },
    { label: 'Aurora Healthcare...', value: 8 },
    { label: 'Envest Pty Ltd', value: 6 },
    { label: 'Loscam Australia P...', value: 5 },
    { label: 'IsAlbi Pty Ltd', value: 3 },
  ];

  const resourceData = [
    { label: 'Zakaria, Maria', value: 40 },
    { label: 'Mardie, Ankit', value: 35 },
    { label: 'Bruce, Robert', value: 30 },
    { label: 'Borela, James', value: 25 },
    { label: 'Bukash, Shafraz', value: 20 },
    { label: 'Thumma, Vinesh', value: 18 },
    { label: 'Akimov, Pavel', value: 15 },
    { label: 'Celton, Jacques', value: 12 },
    { label: 'Kasulevicius, Vic...', value: 10 },
    { label: 'Luthra, Aseem', value: 8 },
    { label: 'Sharma, Vijay', value: 6 },
  ];

  const statusData = [
    { label: 'On Hold', value: 8 },
    { label: 'Scheduled', value: 5 },
    { label: 'Waitin...', value: 15 },
    { label: 'Develop...', value: 12 },
    { label: 'Waitin...', value: 10 },
    { label: 'Escalate', value: 6 },
    { label: 'Waitin...', value: 4 },
  ];

  return (
    <Box className={classes.container}>
      <PageHeader
        title='Service Technician (FO Team)'
        className={classes.pageHeader}
      />

      <Box className={classes.dashboardHeader}>
        <Box />
        <Box className={classes.addWidgetButton}>
          + Add Widget
        </Box>
      </Box>

      {/* Row 1: 4 stat/empty widgets */}
      <Grid className={classes.widgetGrid}>
        <MUIGrid container spacing={3}>
          <GridItem xs={12} sm={6} md={3}>
            <WidgetCard title='Unassigned Open Tickets'>
              <EmptyWidget />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} sm={6} md={3}>
            <WidgetCard title='F&O - Client replied ticket'>
              <EmptyWidget />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} sm={6} md={3}>
            <WidgetCard title='Total F&O Tickets excluding...' total={24}>
              <StatCircleWithLabel value={24} label='Medium - P3' />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} sm={6} md={3}>
            <WidgetCard title='Team Open Tickets by Pri...' total={68}>
              <StatCircleWithLabel value={68} label='Medium - P3' />
            </WidgetCard>
          </GridItem>
        </MUIGrid>
      </Grid>

      {/* Row 2: 2 widgets */}
      <Grid className={classes.widgetGrid}>
        <MUIGrid container spacing={3}>
          <GridItem xs={12} md={4}>
            <WidgetCard title='My Open Tickets by Priority' total={3}>
              <StatCircleWithLabel value={3} label='Medium - P3' />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} md={8}>
            <WidgetCard title='FO Team Open Tickets by client' total={68}>
              <HorizontalBarChart data={clientData} />
            </WidgetCard>
          </GridItem>
        </MUIGrid>
      </Grid>

      {/* Row 3: 3 widgets */}
      <Grid className={classes.widgetGrid}>
        <MUIGrid container spacing={3}>
          <GridItem xs={12} md={4}>
            <WidgetCard title='FO Team Open Tickets by resource' total={68}>
              <HorizontalBarChart data={resourceData} />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} md={4}>
            <WidgetCard title='Open Tickets by Status' total={68}>
              <HorizontalBarChart data={statusData} />
            </WidgetCard>
          </GridItem>
          <GridItem xs={12} md={4}>
            <WidgetCard title='Created Today'>
              <EmptyWidget />
            </WidgetCard>
          </GridItem>
        </MUIGrid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
