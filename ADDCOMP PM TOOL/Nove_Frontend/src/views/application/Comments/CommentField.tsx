import { Box, Typography, Button } from "@mui/material";
import React, { useState } from "react";
import {
  ControlledCustomSelect,
  CustomTextField,
} from "../../components/formsComponents";
import {
  IComment,
  clearCommentListAsync,
  defaultComment,
  fetchCommentListAsync,
  upsertSingleCommentAsync,
} from "../../redux/comments";
import { ICommentField, filter_comment_options } from "./CommentField.types";
import { useFormik } from "formik";
import { object, string } from "yup";
import { error_message } from "../../constants/constants";
import moment from "moment";
import { useDispatchWrapper, useLoggedInUserInfo } from "../../hooks";
import { useSelector } from "react-redux";
import { IStoreState } from "../../redux/initialStoreState";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import CloseIcon from "@mui/icons-material/Close";
import { PageLoader } from "../../components/PageLoader/PageLoader";
import { LoadState } from "../../constants/enums";
import { sortCommentsByDate } from "../../helpers/sortUtils";

export const CustomCommentField: React.FC<ICommentField> = ({
  moduleUUID,
  moduleName,
}) => {
  console.log("moduleUUID...", moduleUUID);
  console.log("moduleName...", moduleName);
  const dispatch = useDispatchWrapper();
  const { first_name, last_name, user_uuid } = useLoggedInUserInfo();
  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.comment.allComments);

  const [comments, setComments] = useState<IComment[]>([]);
  const [filteredComments, setFilteredComments] = useState<IComment[]>([]);
  const [showFilterSelect, setShowFilterSelect] = useState<boolean>(false);
  const [filterBy, setFilterBy] = useState<string>("");

  const { values, errors, handleChange, handleSubmit, setValues } = useFormik({
    initialValues: {
      ...defaultComment,
    },
    validateOnChange: false,
    validationSchema: object({
      comment_remark: string().required(error_message.required),
    }),
    onSubmit: (values) => {
      dispatch(
        upsertSingleCommentAsync(
          {
            ...values,
            record_uuid: moduleUUID,
            table_name: moduleName,
            created_by_name: first_name + " " + last_name,
          },
          (isSuccess, newComment) => {
            if (isSuccess && newComment) {
              setValues({ ...defaultComment });

              // setComments([newComment, ...comments]);
              // setFilteredComments([newComment, ...filteredComments]);

              // Create new arrays with the new comment and sort them
              const updatedComments = sortCommentsByDate([
                newComment,
                ...comments,
              ]);
              const updatedFilteredComments = sortCommentsByDate([
                newComment,
                ...filteredComments,
              ]);

              setComments(updatedComments);
              setFilteredComments(updatedFilteredComments);
            }
          },
        ),
      );
    },
  });

  console.log("values....", values);
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleSubmit();
  };

  const handleFilterChange = (value: string) => {
    if (value.length > 0) {
      const newData = comments.filter((item) => item.table_name === value);
      setFilteredComments(newData);
      setFilterBy(value);
    } else {
      setFilteredComments(comments);
    }
  };

  const handleFilterIconClick = () => {
    if (showFilterSelect) {
      setFilterBy("");
      setFilteredComments(comments);
    }
    setShowFilterSelect(!showFilterSelect);
  };

  React.useEffect(() => {
    if (moduleUUID) {
      dispatch(fetchCommentListAsync(moduleUUID));
    }
  }, []);

  React.useEffect(() => {
    setComments(commentList);
    setFilteredComments(commentList);
  }, [commentList]);

  React.useEffect(() => {
    return () => {
      dispatch(clearCommentListAsync());
    };
  }, []);

  React.useEffect(() => {
    const sortedComments = sortCommentsByDate(commentList);
    setComments(sortedComments);
    setFilteredComments(sortedComments);
  }, [commentList]);

  return (
    <PageLoader
      loading={loading === LoadState.InProgress}
      error={error ? { message: error } : null}
    >
      <Box
        display="flex"
        flexDirection="column"
        sx={{ borderRadius: 1, padding: 2, gap: 1 }}
      >
        <Box
          // component="form"
          component="div"
          onSubmit={handleFormSubmit}
          display="flex"
          flexDirection="column"
          alignItems="flex-end"
          gap={1}
          mb={2}
        >
          <CustomTextField
            id="comment_remark"
            variant="outlined"
            placeholder="add new comment here"
            size="small"
            type="text"
            fullWidth
            multiline
            minRows={2}
            value={values.comment_remark}
            onChange={handleChange}
            error={errors.comment_remark ? true : false}
            helperText={errors.comment_remark}
          />
          <Button
            variant="contained"
            sx={{ minWidth: 120, maxHeight: 36 }}
            size="small"
            // type="submit"
            type="button" // Explicitly set to button
            onClick={handleFormSubmit}
            disabled={values.comment_remark.length < 1}
          >
            Add Comment
          </Button>
        </Box>

        {comments.length > 1 && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
            }}
          >
            {showFilterSelect && (
              <ControlledCustomSelect
                name="status"
                autoWidth
                options={filter_comment_options}
                displayEmpty
                size="small"
                placeholder="Select Module"
                value={filterBy}
                onChange={(evt) =>
                  handleFilterChange(evt.target.value as string)
                }
              />
            )}
            {showFilterSelect ? (
              <CloseIcon
                sx={{ color: "#f56942", cursor: "pointer", fontSize: 32 }}
                onClick={handleFilterIconClick}
              />
            ) : (
              <FilterAltIcon
                sx={{ color: "#f56942", cursor: "pointer", fontSize: 32 }}
                onClick={handleFilterIconClick}
              />
            )}
          </Box>
        )}
        {filteredComments.map((value, idx) => {
          return (
            <Box
              display="flex"
              justifyContent="flex-start"
              alignItems="flex-start"
              marginBottom={2}
              gap={2}
              key={idx}
              sx={{
                padding: "10px 15px",
                borderRadius: 2.5,
                boxShadow: "0px 2px 5px #c6c6c6",
                position: "relative",
              }}
            >
              <Typography
                variant="body1"
                fontSize={12}
                fontWeight={700}
                sx={{
                  position: "absolute",
                  right: 5,
                  top: 5,
                  background: "#f56942",
                  borderRadius: 2,
                  paddingInline: 1,
                  color: "#f7f7f7",
                }}
              >
                {value.table_name}
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  minHeight: 40,
                  minWidth: 40,

                  borderRadius: 20,
                  background: "#f56942",
                  fontWeight: 600,
                  color: "#fff",
                }}
              >
                {value.created_by_name ? value.created_by_name.charAt(0) : ""}
              </Box>
              <Box>
                <Typography variant="body1" fontWeight={500}>
                  <Typography component="span" fontWeight={700}>
                    {value?.created_by_name}
                  </Typography>
                  {`  commented`}
                  <Typography
                    component="span"
                    color="grey"
                    fontSize={14}
                    marginLeft={1}
                    fontWeight={500}
                  >
                    {moment(value.create_ts).fromNow()}
                  </Typography>
                </Typography>
                <Typography
                  variant="body1"
                  color="grey"
                  fontSize={14}
                  marginLeft={1}
                  fontWeight={500}
                >
                  {value.comment_remark}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </PageLoader>
  );
};
