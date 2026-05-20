
const { json, getCookie, getOAuthUser, getGuildMember } = require("./_discord");

exports.handler = async (event) => {
  try {
    const token = getCookie(event, "nrp_access_token");
    if (!token) return json(401, { authenticated: false });

    const user = await getOAuthUser(token);
    const member = await getGuildMember(user.id);

    const roles = Array.isArray(member?.roles) ? member.roles : [];

    return json(200, {
      authenticated: true,
      user,
      isMember: Boolean(member),
      member,
      roles
    });
  } catch (err) {
    console.error(err);
    return json(401, { authenticated: false, error: "Discord Login abgelaufen oder ungültig." });
  }
};
