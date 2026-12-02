import "./globals.css";
import React from "react";
export const metadata = {
    title: "Computer Shop Assistant",
    description: "Shop for PC parts and build a desktop with the help of an assistant.",
};
export default function RootLayout({ children }) {
    return React.createElement("html", { lang: "en" },
        React.createElement("body", null, children));
}
