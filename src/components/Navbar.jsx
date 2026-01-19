import React from "react";

const Navbar = () => {
  return (
    <nav className="flex w-full bg-gray-200 p-4 items-center flex-col justify-center">
      <p className="text-2xl text-center font-bold text-black font-mono">
        // English Department Timetable Maker
      </p>
      <p className="text-xs text-center w-full font-bold text-gray-500 font-mono mt-1">
        Select your shift and class to view the timetable
      </p>
    </nav>
  );
};

export default Navbar;
