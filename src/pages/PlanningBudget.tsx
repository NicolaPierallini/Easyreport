import React, { useState } from 'react';
import { Box, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemText, Tabs, Tab } from '@mui/material';
import BudgetDashboard from '../components/PlanningBudget/BudgetDashboard';
import BudgetInputForm from '../components/PlanningBudget/BudgetInputForm';
import BudgetReportTable from '../components/PlanningBudget/BudgetReportTable';

const drawerWidth = 240;

const PlanningBudget: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <List>
          {['Dashboard', 'Input Budget', 'Report'].map((text, index) => (
            <ListItem button key={text} onClick={() => setTabValue(index)}>
              <ListItemText primary={text} />
            </ListItem>
          ))}
        </List>
      </Drawer>

      {/* Main Content */}
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6">Planning & Budget</Typography>
          </Toolbar>
        </AppBar>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="budget tabs">
          <Tab label="Dashboard" />
          <Tab label="Input Budget" />
          <Tab label="Report" />
        </Tabs>
        {tabValue === 0 && <BudgetDashboard />}
        {tabValue === 1 && <BudgetInputForm />}
        {tabValue === 2 && <BudgetReportTable />}
      </Box>
    </Box>
  );
};

export default PlanningBudget;