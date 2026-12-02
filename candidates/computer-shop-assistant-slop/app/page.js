"use client";

import * as React from "react";
import { useChat } from "@ai-sdk/react";
import { makeCounterScreen } from "../shop.js";

export default makeCounterScreen(React, useChat);
