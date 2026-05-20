
const { redirect, clearCookie } = require("./_discord");

exports.handler = async () => {
  return redirect("/discord-portal.html?logout=success", [
    clearCookie("nrp_access_token"),
    clearCookie("nrp_oauth_state")
  ]);
};
