export type RoyaltyCalculation="gross_percentage"|"net_percentage"|"per_unit";
export function calculateRoyalty(input:{calculation:RoyaltyCalculation;rate:number;grossRevenue:number;netRevenue:number;units:number;ownershipShare:number}):{basis:number;royaltyAmount:number}{
 const {calculation,rate,grossRevenue,netRevenue,units,ownershipShare}=input;
 if(!Number.isFinite(rate)||rate<0||!Number.isFinite(ownershipShare)||ownershipShare<0||ownershipShare>100)throw new Error("Invalid royalty rate or ownership share.");
 if(calculation!=="per_unit"&&rate>100)throw new Error("Percentage royalty rate cannot exceed 100%.");
 const basis=calculation==="gross_percentage"?grossRevenue:calculation==="net_percentage"?netRevenue:units;
 if(!Number.isFinite(basis)||basis<0)throw new Error("Royalty basis must be a finite non-negative number.");
 const raw=basis*(calculation==="per_unit"?rate:rate/100)*(ownershipShare/100);
 return {basis,royaltyAmount:Math.round((raw+Number.EPSILON)*100)/100};
}
