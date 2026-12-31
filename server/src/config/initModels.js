import User from "../models/User.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Task from "../models/Task.js";
import Comment from "../models/Comment.js";
import Notification from "../models/Notification.js";
import RevokedToken from "../models/RevokedToken.js";

const initModels = async () => {
  const models = [
    User,
    Project,
    ProjectMember,
    Task,
    Comment,
    Notification,
    RevokedToken,
  ];

  for (const model of models) {
    await model.init();
  }
};

export default initModels;
