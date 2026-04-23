import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders student login heading", () => {
  localStorage.clear();
  render(<App />);
  expect(screen.getByText(/student login/i)).toBeInTheDocument();
});
