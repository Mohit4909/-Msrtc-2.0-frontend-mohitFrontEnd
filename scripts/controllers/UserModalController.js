angular.module('controlPanelApp').controller('UserModalController', UserModalController);

function UserModalController($scope, DutyManagementService, $timeout, Constants, parent, $uibModalInstance, userObj, $rootScope, MembershipService, MiscServices, $filter, groupArr, md5, SessionService) {


    this.parent = parent;
    var self = this;
    $rootScope.modalInstance = $uibModalInstance;
    $scope.saving = false;
    this.dob = new Date();
    self.selectedGroup = null;
    this.selectedDivision = null;
    this.selectedRegion = null;
    $scope.depots = [];
    this.selectedUser = null;
    this.selectedDepots = null;
    $scope.allGroups = groupArr
    $scope.isPwdMatch = false;
    $scope.isPwdStrong = false;
    $scope.isAllDepotSelected = false;

    console.log('allGroups1', groupArr);

    this.cancel = function () {
        
        $uibModalInstance.dismiss('cancel');
       
    };

    if (userObj !== null) {
        this.selectedUser = userObj;
        $scope.isPwdMatch = true;
        $scope.isPwdStrong = true;
        console.log('userObj', this.selectedUser);
        $scope.accessAllDepots = userObj.accessAllDepots;

        var groupObjArr = $filter('filter')($scope.allGroups, { groupName: this.selectedUser.membershipUserGroups[0].membershipGroup.groupName }, isEqual);
        if (angular.isDefined(groupObjArr) && groupObjArr.length > 0) {

            self.selectedGroup = groupObjArr[0];
           
            setComponentVisibilityForGroup();
        }

        if (angular.isDefined(this.selectedUser.membershipDepotAccesses) && this.selectedUser.membershipDepotAccesses.length > 0) {

            var _existingDepots = [];
            for (var i = 0; i < this.selectedUser.membershipDepotAccesses.length; i++) {

                _existingDepots.push(this.selectedUser.membershipDepotAccesses[i].depot);
            }
            this.selectedDepots = _existingDepots;

            this.selectedDivision = this.selectedDepots[0].msrtcDivisionMaster;

        }

        if ($scope.accessAllDepots) {
            self.selectedDivision = null;
            self.selectedDepots = null;
        }
       

    } else {
        this.selectedUser = {
            userId: null,
            userLogin: "",
            userPassword: "",
            userPasswordRT: "",
            userFname: "",
            userLname: "",
            userPhno: "",
            userActive: true,
            userEmail: "",
            membershipDepotAccesses: null,
            membershipUserGroups: null
        }

        if ($rootScope.singleRegionCode) {
            var _singleRegionArr = $filter('filter')($rootScope.allRegions, { regionCode: $rootScope.singleRegionCode }, isEqual);
            if (angular.isArray(_singleRegionArr) && _singleRegionArr.length > 0) {
                self.selectedRegion = _singleRegionArr[0];
            }
        }

        if ($rootScope.singleDivisionCode) {
            var _singleDivisionArr = $filter('filter')($rootScope.allDivisions, { divisionCode: $rootScope.singleDivisionCode }, isEqual);
            if (angular.isArray(_singleDivisionArr) && _singleDivisionArr.length > 0) {
                self.selectedDivision = _singleDivisionArr[0];
            }
        }


        if ($rootScope.singleDepot) {
            $scope.depots = [];
            var _singleDepot = angular.copy($rootScope.singleDepot);
            $scope.depots.push(_singleDepot);
            self.selectedDepots = [_singleDepot];
        }
    }

    function setComponentVisibilityForGroup() {
        
        if (self.selectedGroup.groupName == Constants.ROLE_ADMIN || self.selectedGroup.groupName == Constants.ROLE_CONTROL_ROOM
            || self.selectedGroup.groupName == Constants.ROLE_CALL_CENTER || self.selectedGroup.groupName == Constants.ROLE_OPERATION_MANAGER) {
            $scope.accessAllRegions = true;
            $scope.accessAllDivisions = true;
            $scope.accessAllDepots = true;
            self.selectedRegion = null;
            self.selectedDivision = null;
            self.selectedDepots = null;
            console.log("1");
        }
        else if (self.selectedGroup.groupName == Constants.ROLE_DEPOT_AFFILIATION_MANAGER) {
            $scope.accessAllRegions = true;
            self.selectedRegion = null;
            $scope.accessAllDivisions = true;
            self.selectedDivision = null;
            $scope.accessAllDepots = false;
            self.selectedDepots = null;
            $scope.isAllDepotSelected = false;
            console.log("2");
        }
        else if (self.selectedGroup.groupName == Constants.ROLE_REGIONAL_MANAGER) {
            $scope.accessAllRegions = false;
            self.selectedRegion = null;
            $scope.accessAllDivisions = true;
            self.selectedDivision = null;
            $scope.accessAllDepots = true;
            self.selectedDepots = null;
            $scope.isAllDepotSelected = false;
            console.log("3");
        }
        else {
            $scope.accessAllRegions = true;
            self.selectedRegion = null;
            $scope.accessAllDivisions = false;
            self.selectedDivision = null;
            $scope.accessAllDepots = false;
            self.selectedDepots = null;
            console.log("4");
        }
    }


    $scope.loadDepotsAsync = function (search) {
    $scope.refresingDepot = true;

    if (self.selectedDivision != null) {
        DutyManagementService.searchDepotByDivision(self.selectedDivision.divisionCode,search).then(function (response) {
            if (response.data !== null && angular.isDefined(response.data) && response.data.length > 0) {
                $scope.depots = response.data;
            }
            $scope.refresingDepot = false;
        
        }, function (err) {
            console.log(err);
            $scope.refresingDepot = false;
        });

    } else {

        DutyManagementService.searchDepot(search).then(function (response) {
            if (response.data !== null && angular.isDefined(response.data) && response.data.length > 0) {
                $scope.depots = response.data;
            }
            $scope.refresingDepot = false;

        }, function (err) {
            console.log(err);
            $scope.refresingDepot = false;
        });

    }
};
    this.reTypePwd = function () {

        $scope.isPwdMatch = (this.selectedUser.userPassword == this.selectedUser.userPasswordRT);
        
    }


    // this.saveUser = function () {
    //     if(self.selectedGroup.groupName == Constants.ROLE_REGIONAL_MANAGER){
    //         console.log('Inside if');
    //         getAllDepotUnderDivisions().then(function () {
    //             console.log('After getAllDepotUnderDivisions'); // This runs correctly after depots are fetched
    //         });
            
    //     }
    //     else if (!(self.selectedGroup.groupName == Constants.ROLE_ADMIN || self.selectedGroup.groupName == Constants.ROLE_CONTROL_ROOM
    //         || self.selectedGroup.groupName == Constants.ROLE_CALL_CENTER || self.selectedGroup.groupName == Constants.ROLE_OPERATION_MANAGER
    //         //|| self.selectedGroup.groupName == Constants.ROLE_REGIONAL_MANAGER
    //         )) {
           
    //         if (self.selectedDepots == null) {
    //             WindowAlert("Please add depot.", WindowAlertType.WARNING);
    //             return;
    //         }
    //     }
    //     else {
    //         // accessDepots();
    //         var _depotAccess = [];

	// 	    if(self.selectedDepots !== null){
	// 		    for (var i = 0; i < self.selectedDepots.length; i++) {

	// 			    _depotAccess.push(
	// 				{
	// 					depot: self.selectedDepots[i],
	// 					accessGranted: 1
	// 				});
	// 		    }
	// 	    }
    //     }

    //     // if(self.selectedGroup.groupName == Constants.ROLE_REGIONAL_MANAGER){
    //     //     getAllDivisions();
    //     // }

    //     // var _depotAccess = [];

	// 	// if(self.selectedDepots !== null){
	// 	// 	for (var i = 0; i < self.selectedDepots.length; i++) {

	// 	// 		_depotAccess.push(
	// 	// 			{
	// 	// 				depot: self.selectedDepots[i],
	// 	// 				accessGranted: 1
	// 	// 			});
	// 	// 	}
	// 	// }
    //     console.log('before payload');
    //     var payload = {
    //         userId: this.selectedUser.userId,
    //         userLogin: this.selectedUser.userLogin,
    //         userFname: this.selectedUser.userFname,
    //         userLname: this.selectedUser.userLname,
    //         userPhno: this.selectedUser.userPhno,
    //         userActive: true,
    //         userEmail: this.selectedUser.userEmail,
    //         membershipDepotAccesses: _depotAccess,
    //         membershipUserGroups: [{ membershipGroup: self.selectedGroup }],
    //         membershipAccount: SessionService.getUserAccount()
    //     };

    //     console.log('payload  ',payload);

    //     if (!this.selectedUser.userId) {
    //         payload.userPassword = md5.createHash(this.selectedUser.userPassword);
    //     }

    //     console.log('save user', payload);
    //     $scope.saving = true;
    //     MembershipService.saveUser(payload).then(function (response) {
    //         console.log('after user creation', response);
    //         if (response.data !== null && angular.isDefined(response.data)) {
    //             if (response.data == "") {
    //                 WindowAlert("Unable to create user.", WindowAlertType.ERROR);
    //             }

    //             $scope.saving = false;
    //             parent.callServer();
    //             $uibModalInstance.dismiss('cancel');
    //         } else {

    //         }

    //     }, function (data, status, headers, config) {
    //         //console.log('save user response', data);
    //         WindowAlert(data.data, WindowAlertType.ERROR);
    //         return;
    //     });

    // }

    this.saveUser = function () {
        if (self.selectedGroup.groupName === Constants.ROLE_REGIONAL_MANAGER) {
            console.log('Inside if');
    
            getAllDepotUnderDivisions().then(function (_depotAccess) {
                console.log('After getAllDepotUnderDivisions');
    
                // ✅ Build payload AFTER depots are fetched
                var payload = {
                    userId: self.selectedUser.userId,
                    userLogin: self.selectedUser.userLogin,
                    userFname: self.selectedUser.userFname,
                    userLname: self.selectedUser.userLname,
                    userPhno: self.selectedUser.userPhno,
                    userActive: true,
                    userEmail: self.selectedUser.userEmail,
                    membershipDepotAccesses: _depotAccess,
                    membershipUserGroups: [{ membershipGroup: self.selectedGroup }],
                    membershipAccount: SessionService.getUserAccount()
                };
    
                if (!self.selectedUser.userId) {
                    payload.userPassword = md5.createHash(self.selectedUser.userPassword);
                }
    
                console.log('payload', payload);
                $scope.saving = true;
    
                MembershipService.saveUser(payload).then(function (response) {
                    console.log('after user creation', response);
                    if (response.data === "") {
                        WindowAlert("Unable to create user.", WindowAlertType.ERROR);
                    }
                    $scope.saving = false;
                    parent.callServer();
                    $uibModalInstance.dismiss('cancel');
                }, function (data) {
                    WindowAlert(data.data, WindowAlertType.ERROR);
                });
            });
    
        } else {
            // ✅ For other roles
            var _depotAccess = [];
    
            if (!(self.selectedGroup.groupName === Constants.ROLE_ADMIN ||
                self.selectedGroup.groupName === Constants.ROLE_CONTROL_ROOM ||
                self.selectedGroup.groupName === Constants.ROLE_CALL_CENTER ||
                self.selectedGroup.groupName === Constants.ROLE_OPERATION_MANAGER)) {
    
                if (self.selectedDepots == null) {
                    WindowAlert("Please add depot.", WindowAlertType.WARNING);
                    return;
                }
            }
    
            if (self.selectedDepots !== null) {
                for (var i = 0; i < self.selectedDepots.length; i++) {
                    _depotAccess.push({
                        depot: self.selectedDepots[i],
                        accessGranted: 1
                    });
                }
            }
    
            var payload = {
                userId: self.selectedUser.userId,
                userLogin: self.selectedUser.userLogin,
                userFname: self.selectedUser.userFname,
                userLname: self.selectedUser.userLname,
                userPhno: self.selectedUser.userPhno,
                userActive: true,
                userEmail: self.selectedUser.userEmail,
                membershipDepotAccesses: _depotAccess,
                membershipUserGroups: [{ membershipGroup: self.selectedGroup }],
                membershipAccount: SessionService.getUserAccount()
            };
    
            if (!self.selectedUser.userId) {
                payload.userPassword = md5.createHash(self.selectedUser.userPassword);
            }
    
            console.log('payload', payload);
            $scope.saving = true;
    
            MembershipService.saveUser(payload).then(function (response) {
                console.log('after user creation', response);
                if (response.data === "") {
                    WindowAlert("Unable to create user.", WindowAlertType.ERROR);
                }
                $scope.saving = false;
                parent.callServer();
                $uibModalInstance.dismiss('cancel');
            }, function (data) {
                WindowAlert(data.data, WindowAlertType.ERROR);
            });
        }
    };
    

    // function getAllDepotUnderDivisions(){
    //     var _depotAccess = [];
    //     console.log('inside getAllDepotUnderDivisions');
    //     console.log('selected region', self.selectedRegion.regionCode);
    //     DutyManagementService.searchDivisionByRegion(self.selectedRegion.regionCode, '*').then(function (response) {
    //         console.log('get all divisions', response.data)
    //         for (var i = 0; i < response.data.length; i++) {
    //             console.log('get all divisions as payload', response.data[i].divisionCode);
    //             DutyManagementService.searchDepotByDivision(response.data[i].divisionCode, '*').then(function (response) {
    //                 console.log('get all depot', response.data);
    //                 for(var j = 0; j < response.data.length; j++){
    //                     _depotAccess.push(
    //                         {
    //                             depot: response.data[j].depotCode,
    //                             accessGranted: 1
    //                         });
    //                     //console.log('response.data[j].depotCode  :  ',response.data[j].depotCode);
    //                     console.log('_depotAccess  :  ',_depotAccess);

    //                 }


    //             }, function (err) {
    //                 console.log(err);
    //             });


    //         }

    //     }, function (err) {
    //             console.log(err);
    //         });
            

    // }
    function getAllDepotUnderDivisions() {
        var _depotAccess = [];
    
        console.log('inside getAllDepotUnderDivisions');
        console.log('selected region', self.selectedRegion.regionCode);
    
        return DutyManagementService.searchDivisionByRegion(self.selectedRegion.regionCode, '*')
            .then(function (response) {
                var divisionList = response.data;
                console.log('get all divisions', divisionList);
    
                var depotPromises = [];
    
                for (var i = 0; i < divisionList.length; i++) {
                    var divisionCode = divisionList[i].divisionCode;
    
                    var depotPromise = DutyManagementService.searchDepotByDivision(divisionCode, '*')
                        .then(function (res) {
                            for (var j = 0; j < res.data.length; j++) {
                                _depotAccess.push({
                                    depot: res.data[j],
                                    accessGranted: 1
                                });
                            }
                        });
    
                    depotPromises.push(depotPromise);
                }
    
                return Promise.all(depotPromises).then(function () {
                    self.selectedDepots = _depotAccess;
                    console.log('All depots fetched:', _depotAccess);
                    return _depotAccess; 
                });
            })
            .catch(function (err) {
                console.log('Error in getAllDepotUnderDivisions:', err);
            });
    }
    



    // function accessDepots(){
    //     var _depotAccess = [];

	// 	if(self.selectedDepots !== null){
	// 		for (var i = 0; i < self.selectedDepots.length; i++) {

	// 			_depotAccess.push(
	// 				{
	// 					depot: self.selectedDepots[i],
	// 					accessGranted: 1
	// 				});
	// 		}
	// 	}
    // }

    $scope.clickedAll = function () {
        
        $scope.isAllDepotSelected = !$scope.isAllDepotSelected;
        $timeout(function () {
            allDepotChecked();
        }, 500);
    }

    function allDepotChecked() {
        
        console.log('allDepotChecked clicked', $scope.isAllDepotSelected);
        console.log('selected division', self.selectedDivision);

        if ($scope.isAllDepotSelected) {
            $scope.refresingDepot = true;
            DutyManagementService.getAllDepots(self.selectedDivision.divisionCode).then(function (response) {
                console.log('get all depots', response.data);
                if (response.data !== null && angular.isDefined(response.data)) {

                    $scope.depots = [];
                    self.selectedDepots = [];

                    for (var i = 0; i < response.data.length; i++) {

                        $scope.depots.push(response.data[i]);
                        self.selectedDepots.push(response.data[i]);
                    }
                }

                $scope.refresingDepot = false;

            }, function (err) {
                console.log(err);
            });
        }
       
    }

    $scope.onRoleSelected = function (item, model) {

        setComponentVisibilityForGroup();
        
    }

    $scope.onRegionSelected = function (item, model) {

        if (self.selectedRegion == null) {
            $scope.depots = [];
            self.selectedDepots = null;
            $scope.isAllDepotSelected = false;
        }
      
    }

    $scope.onDivisionSelected = function (item, model) {

        if (self.selectedDivision == null) {
            $scope.depots = [];
            self.selectedDepots = null;
            $scope.isAllDepotSelected = false;
        }
      
    }

    var strongRegularExp = new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})");
    var mediumRegularExp = new RegExp("^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*[0-9]))|((?=.*[A-Z])(?=.*[0-9])))(?=.{6,})");

    $scope.checkpwdStrength = {
        "width": "80px",
        "line-height": "20px",
        "text-align": "center",
        "padding": "2px"
    };
    $scope.strengthText = "";

    $scope.validationInputPwdText = function (value) {
        if (value.length == 0) $scope.strengthText = "";
        $scope.isPwdMatch = false;

        if (strongRegularExp.test(value)) {
            $scope.checkpwdStrength["background-color"] = "green";
            $scope.checkpwdStrength["color"] = "white";
            $scope.strengthText = "Strong";
            $scope.isPwdStrong = true;
        } else if (mediumRegularExp.test(value)) {
            $scope.checkpwdStrength["background-color"] = "orange";
            $scope.checkpwdStrength["color"] = "black";
            $scope.strengthText = "Medium";
            $scope.isPwdStrong = false;
        } else {
            $scope.checkpwdStrength["background-color"] = "red";
            $scope.checkpwdStrength["color"] = "black";
            $scope.strengthText = "Week";
            $scope.isPwdStrong = false;
        }
    };

}