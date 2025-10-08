import { Grid, InputAdornment, Switch, Typography } from "@mui/material";
import React, { useState } from "react";
import { isNotNull } from "../../helpers/isNotNull";
import { TextFieldWithLabel } from "../TextFieldWithLabel/TextFieldWithLabel";
import { displayPriceFormat } from "../../helpers/displayPriceFormat";

export interface IDiscountAndTaxFieldProps {
  disabledAll?: boolean;
  percentageTitle: string;
  percentage: string | number | null;
  onPercentageChange: (data: number) => void;
  percentageValueTitle: string;
  percentageValue: string | number | null;
  onPercentageValueChange: (data: number) => void;
}

export const DiscountAndTaxField: React.FC<IDiscountAndTaxFieldProps> = ({
  disabledAll,
  percentageTitle,
  percentage,
  onPercentageChange,
  percentageValueTitle,
  percentageValue,
  onPercentageValueChange,
}) => {
  const [showAmountType, setShowAmountType] = useState(false);

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={4}>
        <TextFieldWithLabel
          heading={percentageTitle}
          fullWidth
          type="number"
          value={isNotNull(percentage)}
          onChange={(evt) => {
            setShowAmountType(false);
            onPercentageChange(Number(evt.target.value));
            if (isNotNull(evt.target.value) === 0) {
              onPercentageValueChange(Number(evt.target.value));
            }
          }}
          disabled={showAmountType || disabledAll}
          InputProps={{
            endAdornment: <InputAdornment position="end">%</InputAdornment>,
          }}
        />
      </Grid>
      <Grid
        item
        xs={12}
        md={4}
        sx={{ display: "flex", alignItems: "center", mt: 5 }}
      >
        <Typography variant="h5" sx={{ color: "GrayText" }} fontWeight={600}>
          %
        </Typography>
        <Switch
          checked={showAmountType}
          onChange={(e, checked) => {
            if (checked) {
              onPercentageChange(0);
            } else {
              onPercentageValueChange(0);
            }
            setShowAmountType(checked);
          }}
          disabled={disabledAll}
        />
        <Typography variant="h5" sx={{ color: "GrayText" }} fontWeight={600}>
          Amount
        </Typography>
      </Grid>
      {/* <Grid item xs={12} md={3} /> */}
      <Grid item xs={12} md={4}>
        {showAmountType ? (
          <TextFieldWithLabel
            heading={percentageValueTitle}
            fullWidth
            type="number"
            disabled={!showAmountType}
            value={isNotNull(percentageValue)}
            onChange={(evt) => {
              setShowAmountType(true);
              onPercentageValueChange(Number(evt.target.value));
            }}
          />
        ) : (
          <TextFieldWithLabel
            heading={percentageValueTitle}
            disabled
            fullWidth
            value={displayPriceFormat(percentageValue)}
          />
        )}
      </Grid>
    </Grid>
  );
};
