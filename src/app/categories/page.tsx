import React from "react";
import CategoriesClient from "@/components/categories/CategoriesClient";

export const metadata = {
  title: "Product Categories",
  description: "Browse 3D printed collections by category at PrintX Studio.",
};

export default function CategoriesPage() {
  return <CategoriesClient />;
}
