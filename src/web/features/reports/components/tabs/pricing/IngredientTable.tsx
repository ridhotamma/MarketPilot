import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Button,
  Card,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { CogsInput, CogsResult, Ingredient } from '~/shared/types';
import { formatCurrency, formatPercent } from '~/shared/format';
import { NumberInput } from '~/web/components/ui/NumberInput';

const UNIT_OPTIONS = ['gram', 'kg', 'ons', 'ml', 'liter', 'pcs', 'portion', 'set', 'sheet', 'pack'];

const compactCellSx = {
  '& .MuiInputBase-input': {
    fontSize: '0.8rem',
    paddingTop: '7px',
    paddingBottom: '7px',
    paddingLeft: '8px',
    paddingRight: '8px',
  },
  '& .MuiInputAdornment-root': { marginLeft: 0 },
  '& .MuiInputAdornment-root .MuiTypography-root': { fontSize: '0.62rem', fontWeight: 700 },
};

interface IngredientTableProps {
  cogsInput: CogsInput;
  cogsResult: CogsResult;
  onChange: (next: CogsInput) => void;
}

export function IngredientTable({ cogsInput, cogsResult, onChange }: IngredientTableProps) {
  const breakdownById = new Map(cogsResult.ingredientBreakdown.map((item) => [item.id, item]));
  const updateIngredient = (id: string, patch: Partial<Ingredient>) =>
    onChange({ ...cogsInput, ingredients: cogsInput.ingredients.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const addIngredient = () =>
    onChange({
      ...cogsInput,
      ingredients: [
        ...cogsInput.ingredients,
        {
          id: `ingredient-new-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: 'New ingredient',
          qtyPerPortion: 100,
          unit: 'gram',
          packPrice: 20_000,
          packSize: 1,
          packUnit: 'kg',
        },
      ],
    });
  const removeIngredient = (id: string) =>
    onChange({ ...cogsInput, ingredients: cogsInput.ingredients.filter((item) => item.id !== id) });
  return (
    <>
      <datalist id="unit-options">
        {UNIT_OPTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>
      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <ShoppingBasketOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Ingredients per portion</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Enter the quantity used for <strong>one portion</strong> and the pack price/size when buying. Units convert
          automatically (gram/kg, ml/liter, pcs/portion/sheet).
        </Typography>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <Table size="small" sx={{ minWidth: 860, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell>Ingredient</TableCell>
                <TableCell sx={{ width: 86 }}>Qty / portion</TableCell>
                <TableCell sx={{ width: 108 }}>Unit</TableCell>
                <TableCell sx={{ width: 146 }}>Pack price</TableCell>
                <TableCell sx={{ width: 78 }}>Pack size</TableCell>
                <TableCell sx={{ width: 88 }}>Pack unit</TableCell>
                <TableCell align="right" sx={{ width: 118 }}>
                  Cost / portion
                </TableCell>
                <TableCell sx={{ width: 40 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {cogsInput.ingredients.map((ingredient) => {
                const item = breakdownById.get(ingredient.id);
                return (
                  <TableRow key={ingredient.id} sx={item?.warning ? { bgcolor: '#fbf3e5' } : undefined}>
                    <TableCell>
                      <TextField
                        fullWidth
                        sx={compactCellSx}
                        value={ingredient.name}
                        onChange={(event) => updateIngredient(ingredient.id, { name: event.target.value })}
                        slotProps={{ htmlInput: { 'aria-label': 'Ingredient name' } }}
                      />
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={ingredient.qtyPerPortion}
                        decimals
                        onChange={(value) => updateIngredient(ingredient.id, { qtyPerPortion: value })}
                        ariaLabel={`${ingredient.name} quantity per portion`}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        sx={compactCellSx}
                        value={ingredient.unit}
                        onChange={(event) => updateIngredient(ingredient.id, { unit: event.target.value })}
                        slotProps={{ htmlInput: { list: 'unit-options', 'aria-label': `${ingredient.name} unit` } }}
                      />
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={ingredient.packPrice}
                        onChange={(value) => updateIngredient(ingredient.id, { packPrice: value })}
                        prefix="IDR"
                        ariaLabel={`${ingredient.name} pack price`}
                      />
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={ingredient.packSize}
                        decimals
                        min={0.0001}
                        onChange={(value) => updateIngredient(ingredient.id, { packSize: value })}
                        ariaLabel={`${ingredient.name} pack size`}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        sx={compactCellSx}
                        value={ingredient.packUnit}
                        onChange={(event) => updateIngredient(ingredient.id, { packUnit: event.target.value })}
                        slotProps={{ htmlInput: { list: 'unit-options', 'aria-label': `${ingredient.name} pack unit` } }}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 750, minWidth: 110 }}>
                      {formatCurrency(item?.costPerPortion ?? 0)}
                      {item?.warning ? (
                        <Tooltip title={item.warning}>
                          <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'warning.main', ml: 0.4, verticalAlign: '-2px' }} />
                        </Tooltip>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        aria-label={`Remove ${ingredient.name}`}
                        onClick={() => removeIngredient(ingredient.id)}
                        sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {cogsInput.ingredients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No ingredients yet. Click “Add ingredient” to start calculating.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
            <TableFooter>
              <TableRow sx={{ '& td': { bgcolor: '#f6f9fa', borderBottom: 'none', fontWeight: 750 } }}>
                <TableCell colSpan={6}>
                  Total ingredient cost / portion{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    (
                    {formatPercent(
                      cogsResult.sellingPrice > 0 ? (cogsResult.ingredientCostPerPortion / cogsResult.sellingPrice) * 100 : 0,
                    )}{' '}
                    of selling price)
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'primary.main' }}>
                  {formatCurrency(cogsResult.ingredientCostPerPortion)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.25 }}>
          <Button size="small" variant="outlined" startIcon={<AddRoundedIcon />} onClick={addIngredient}>
            Add ingredient
          </Button>
          <Typography variant="caption" color="text.secondary">
            Mismatched units (e.g. gram vs liter) show a warning icon on the row.
          </Typography>
        </Stack>
      </Card>
    </>
  );
}
