import { createBrowserRouter } from "react-router";
import App from "./App";
import Home from "./pages/Home";
import Room from "./pages/Room";
import RoomErrorBoundary from "./pages/RoomErrorBoundary";
export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "jam/:code",
        element: <Room />,
        errorElement: <RoomErrorBoundary />,
      },
    ],
  },
]);