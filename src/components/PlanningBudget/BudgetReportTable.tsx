import React from 'react';
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography } from '@mui/material';

// Dati mock
const rows = [
  { category: 'Marketing', budget: 5000, actual: 4500, variance: 500 },
  // Aggiungi altre righe
];

const BudgetReportTable: React.FC = () => {
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h5">Report Budget</Typography>
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Categoria</TableCell>
              <TableCell align="right">Budget</TableCell>
              <TableCell align="right">Actual</TableCell>
              <TableCell align="right">Varianza</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.category}>
                <TableCell>{row.category}</TableCell>
                <TableCell align="right">€{row.budget}</TableCell>
                <TableCell align="right">€{row.actual}</TableCell>
                <TableCell align="right">€{row.variance}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default BudgetReportTable;