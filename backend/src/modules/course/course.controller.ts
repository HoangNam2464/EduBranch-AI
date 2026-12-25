import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SubjectDto } from "./dto/subject.dto";
import { RotateInviteDto } from "./dto/rotate-invite.dto";
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from "@nestjs/common";
import { CourseService } from "./course.service";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";
import { EnrollCourseDto } from "./dto/enroll-course.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";

@ApiTags("Courses")
@ApiBearerAuth()
@Controller("courses")
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @Roles("LECTURER")
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createCourse(
    @Body() dto: CreateCourseDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.createCourse(user.id, dto);
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER")
  @Get()
  async getMyCourses(
    @CurrentUser() user: { id: string; role: string },
    @Query("includeArchived") includeArchived?: string,
  ) {
    const courses =
      includeArchived === "true"
        ? await this.courseService.getCoursesByLecturer(user.id, true)
        : await this.courseService.getCoursesByLecturer(user.id);
    return { status: "SUCCESS", data: courses };
  }

  @Roles("STUDENT")
  @ApiOperation({ summary: "Join a course as a student" })
  @ApiResponse({ status: 410, description: "Invite expired or disabled" })
  @ApiResponse({ status: 409, description: "Already enrolled or course archived" })
  @Post("enroll")
  @HttpCode(HttpStatus.OK)
  async enrollCourse(
    @Body() dto: EnrollCourseDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.enrollStudentByInviteCode(
      user.id,
      dto.inviteCode,
    );
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER", "ADMIN")
  @Get("subjects")
  async listSubjects(@CurrentUser() user: { id: string; role: string }) {
    return { status: "SUCCESS", data: await this.courseService.listSubjects(user.role === "ADMIN", user.id) };
  }

  @Roles("ADMIN")
  @Put("subjects")
  async saveSubject(@Body() dto: SubjectDto) {
    return { status: "SUCCESS", data: await this.courseService.saveSubject(dto) };
  }

  @Get(":courseId")
  async getCourse(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.getCourseForViewer(courseId, user);
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER")
  @Put(":courseId")
  async updateCourse(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.updateCourse(courseId, user.id, dto);
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER")
  @Patch(":courseId/archive")
  @HttpCode(HttpStatus.OK)
  async archiveCourse(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.archiveCourse(courseId, user.id);
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER")
  @Patch(":courseId/restore")
  @HttpCode(HttpStatus.OK)
  async restoreCourse(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const course = await this.courseService.restoreCourse(courseId, user.id);
    return { status: "SUCCESS", data: course };
  }

  @Roles("LECTURER")
  @Get(":courseId/invite-code")
  async getInviteCode(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.courseService.getInviteCode(courseId, user.id);
    return { status: "SUCCESS", data };
  }

  @Roles("LECTURER")
  @ApiOperation({ summary: "Replace the invite code for a course you teach" })
  @ApiResponse({ status: 201, description: "New inviteCode, isActive and expiresAt in data. Previous code invalidated." })
  @ApiResponse({ status: 400, description: "Unsupported duration or invalid course ID" })
  @ApiResponse({ status: 403, description: "Only the course lecturer may issue codes" })
  @ApiResponse({ status: 409, description: "Course archived or code collision" })
  @Post(":courseId/invite-code")
  async rotateInviteCode(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: RotateInviteDto = {},
  ) {
    const data = await this.courseService.rotateInviteCode(courseId, user.id, dto.hours ?? 2);
    return { status: "SUCCESS", data };
  }

  @Roles("LECTURER")
  @Delete(":courseId/invite-code")
  async disableInviteCode(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.courseService.disableInviteCode(courseId, user.id);
    return { status: "SUCCESS", data };
  }

  @Roles("LECTURER", "ADMIN")
  @Delete(":courseId/students/:studentId")
  async removeStudent(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @Param("studentId", ParseUUIDPipe) studentId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.courseService.removeStudent(courseId, studentId, user);
    return { status: "SUCCESS", data };
  }

  @Get(":courseId/students")
  async getCourseStudents(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.courseService.getCourseStudents(courseId, user);
    return { status: "SUCCESS", data };
  }
}
