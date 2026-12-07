const createError = require("http-errors");
const { Op } = require("sequelize");

const findOr404 = async (Model, id, options = {}) => {
  const instance = await Model.findByPk(id, options);
  if (!instance) throw createError(404, `${Model.name} with id=${id} not found`);
  return instance;
};

const findIdGreaterThan = async (Model, value) => {
  value ??= Math.floor((await Model.count()) / 2);
  const data = await Model.findAll({
    where: { id: { [Op.gt]: value } },
    order: [["id", "ASC"]],
  });
  return { value, count: data.length, data };
};

module.exports = { findOr404, findIdGreaterThan };
