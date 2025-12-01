import React, { useState } from 'react';
import { Box, TextField, Button, Typography } from '@mui/material';

const BudgetInputForm: React.FC = () => {
  const [formData, setFormData] = useState({ category: '', amount: 0 });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = () => {
    // Logica per salvare (mock)
    alert(`Salvato: ${formData.category} - €${formData.amount}`);
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h5">Input Budget</Typography>
      <TextField label="Categoria" name="category" value={formData.category} onChange={handleChange} fullWidth sx={{ mt: 2 }} />
      <TextField label="Importo" name="amount" type="number" value={formData.amount} onChange={handleChange} fullWidth sx={{ mt: 2 }} />
      <Button variant="contained" onClick={handleSubmit} sx={{ mt: 2 }}>Salva</Button>
    </Box>
  );
};

export default BudgetInputForm;