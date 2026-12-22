import customerMenu from "./customer.menu";
import dashboardMenu from "./dashboard.menu";
import AccountsMenu from "./accounts.menu";
import productMenu from "./product.menu";
import purchaseMenu from "./purchase.menu";
import reportsMenu from "./reports.menu";
import sellMenu from "./sell.menu";
import settingsMenu from "./settings.menu";


const navItems = [
  ...dashboardMenu,
  ...productMenu,
  ...customerMenu,
  ...purchaseMenu,
  ...sellMenu,
  ...AccountsMenu,
  ...reportsMenu,
  ...settingsMenu,
  
];

export default navItems;
