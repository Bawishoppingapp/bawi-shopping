import { fireEvent, render, screen } from "@testing-library/react-native";
import { router, useFocusEffect } from "expo-router";
import { useEffect } from "react";

import SellStatusScreen from "@/app/sell/status";
import { getPendingApplicationId } from "../services/pending-application-storage";
import { getSellerApplicationStatus } from "../services/seller-application-client";

jest.mock("../services/pending-application-storage", () => ({
  getPendingApplicationId: jest.fn(),
  clearPendingApplicationId: jest.fn(),
}));
jest.mock("../services/seller-application-client", () => ({
  getSellerApplicationStatus: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useFocusEffect).mockImplementation((callback) => useEffect(callback, [callback]));
  jest.mocked(getPendingApplicationId).mockResolvedValue("app_1");
  jest.mocked(getSellerApplicationStatus).mockResolvedValue({ id: "app_1", store_name: "Bawi", status: "approved" } as never);
});

test("an approved seller who already activated can go straight to seller log in", async () => {
  await render(<SellStatusScreen />);

  expect(await screen.findByText("Activate my storefront")).toBeTruthy();
  fireEvent.press(screen.getByText(/Already activated\?/));
  expect(router.push).toHaveBeenCalledWith("/sell/login");
});
