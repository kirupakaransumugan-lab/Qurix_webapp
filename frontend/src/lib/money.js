const lkr = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" });
export const money = (n) => "LKR " + lkr.format(n);
