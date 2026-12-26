// src/routes/index.jsx
import { lazy } from "react";
import {
  FaUsers,
  FaTachometerAlt,
  FaBolt,
  FaCity,
  FaImages,
  FaCalendarAlt,
  FaObjectGroup,
  FaCreditCard,
  FaListAlt,
  FaUserTie,
  FaUserCheck,
  FaThList,
  FaCommentAlt,
  FaSortNumericDown,
} from "react-icons/fa";

const SocietyDashboard = lazy(() => import("../pages/SocietyDashboard"));
const ServiceCategoryPage = lazy(() =>
  import("../pages/ServiceCategoryPage")
);
const UserManagementPage = lazy(() =>
  import("../pages/UserManagementPage")
);
const EmployeeManagementPage = lazy(() =>
  import("../pages/EmployeeManagementPage")
);
const EmployeeWiseUsersPage = lazy(() =>
  import("../pages/EmployeeWiseUsersPage")
);
const SequencingPage = lazy(() =>
  import("../pages/SequencingPage")
);
const TatkalServicePage = lazy(() =>
  import("../pages/TatkalServicePage")
);
const ColonyManagementPage = lazy(() =>
  import("../pages/ColonyManagementPage")
);
const SliderManagementPage = lazy(() =>
  import("../pages/SliderManagementPage")
);
const AvailabilityPage = lazy(() =>
  import("../pages/AvailabilityPage")
);
const MainCategoryPage = lazy(() =>
  import("../pages/MainCategoryPage")
);
const SubscriptionManagementPage = lazy(() =>
  import("../pages/SubscriptionManagementPage")
);
const PlanManagementPage = lazy(() =>
  import("../pages/PlanManagementPage")
);
const CommunityCategoryPage = lazy(() =>
  import("../pages/CommunityCategoryPage")
);
const CommunityPostPage = lazy(() =>
  import("../pages/CommunityPostPage")
);

const routes = [
  {
    path: "/dashboard",
    component: SocietyDashboard,
    name: "Dashboard",
    icon: FaTachometerAlt,
  },
  {
    path: "/service-categories",
    component: ServiceCategoryPage,
    name: "Service Categories",
    icon: FaUsers,
  },
  {
    path: "/main-categories",
    component: MainCategoryPage,
    name: "Main Categories",
    icon: FaObjectGroup,
  },
  {
    path: "/sequencing",
    component: SequencingPage,
    name: "Provider Sequencing",
    icon: FaSortNumericDown,
  },
  {
    path: "/users",
    component: UserManagementPage,
    name: "Users",
    icon: FaUsers,
  },
  {
    path: "/employees",
    component: EmployeeManagementPage,
    name: "Create & Manage Employee",
    icon: FaUserTie,
  },
  {
    path: "/employee-onboardings",
    component: EmployeeWiseUsersPage,
    name: "Employee-Wise Users",
    icon: FaUserCheck,
  },
  {
    path: "/tatkal-services",
    component: TatkalServicePage,
    name: "Tatkal Services",
    icon: FaBolt,
  },
  {
    path: "/colonies",
    component: ColonyManagementPage,
    name: "Colonies",
    icon: FaCity,
  },
  {
    path: "/sliders",
    component: SliderManagementPage,
    name: "Sliders",
    icon: FaImages,
  },
  {
    path: "/availability",
    component: AvailabilityPage,
    name: "Availability",
    icon: FaCalendarAlt,
  },
  {
    path: "/subscriptions",
    component: SubscriptionManagementPage,
    name: "Subscriptions",
    icon: FaCreditCard,
  },
  {
    path: "/plans",
    component: PlanManagementPage,
    name: "Subscription Plans",
    icon: FaListAlt,
  },
  {
    path: "/community-categories",
    component: CommunityCategoryPage,
    name: "Community Categories",
    icon: FaThList,
  },
  {
    path: "/community-posts",
    component: CommunityPostPage,
    name: "Community Posts",
    icon: FaCommentAlt,
  },
];

export default routes;
