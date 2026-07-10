/**
 * Created by Ideation on 24-01-2017.
 */
/// <reference path="../utility.js" />
/// <reference path="../AppConstants.js" />

angular.module('controlPanelApp').controller('MonitoringController', MonitoringController);
function MonitoringController($scope, leafletMapEvents, leafletMarkerEvents, MonitoringService, $timeout, $localStorage, $filter, leafletData, leafletBoundsHelpers, MiscServices, Constants, $http, DutyManagementService, $rootScope) {
    var self = this;

    //Scope variables
    $scope.depots = null;
   // self.selectedAgency = [];
    //$scope.selectedDepot = null;
   // $scope.selectedRoute = null;
    $scope.selectedStopMarker = null;
   // $scope.selectedRegnNo = null;
    $scope.selectedTab = 'depot_route';
    $scope.isCustomBoundSet = false;
    $scope.showOutOfPath = true;
    $scope.onlyOutOfPath = false;
    $scope.pannedOrZoomed = false;
    $scope.showside = false;
    $scope.menudown = false;
    $scope.refresing = false;

    $scope.testMode = false;
    $scope.hightlightThreadVar = undefined;
    $scope.highlight = { totalVehicleCount: 0, liveVehicleCount: 0, activeVehicleCount: 0 };

    self.selectedAgencies = [];
    self.selectedDepots = [];
    self.selectedRoutes = [];
    self.selectedVTUs = [];
    $scope.selectedVehicleTypes = [];
    self.selectedRegnNos = [];
    $scope.isClustered = false;
    $scope.isoutOfPath = false;
    self.selectedDivision = null;
    self.selectedVehicleType = null;
    self.allDivisions = [];
    self.allVehicleTypes = [];
    self.matchingStops = [];
    self.selectedStop = null;
    var mapMarkers = {};
    $scope.stoppages = [];
    $scope.sidedispData = {
        vehicleNo: "",
        routeCode: "",
        source: "",
        destination: "",
        latitude: "",
        longitude: "",
        location: "",
        eventTime: "",
        depot: "",
        division: "",
        driverName: "",
        driverPhone: "",
        conductorName: "",
        conductorPhone: "",
        vehicleMake: "",
        vehicleType: "",
        casualContract: false
    };

    $scope.scheduleData = {
        tripNo: "",
        route: "",
        sta: "",
        std: ""
    };
    $scope.onlyScheduled = true;

    $scope.selectedRouteCode = '';
    $localStorage.vehicleMetaData = { "vehicleRegNo": '' };
    $scope.lineTrackerOn = false;
    $scope.selectedVehicleETA = null;
    $scope.vehicleBlink;

    var navbarHeight = angular.element(".navbar")[0].offsetHeight;
    $scope.iframeHeight = window.innerHeight - navbarHeight - 55;
    console.log("Height :", $scope.iframeHeight);
    console.log('VEHICLE_LOC_REFRESH_INTERVAL', Constants.VEHICLE_LOC_REFRESH_INTERVAL);

    //Scope variables

    $scope.map = {
        defaults: {
            tileLayer: 'https://{s}.tile.osm.org/{z}/{x}/{y}.png',
            maxZoom: 18,
            minZoom: 6,
            doubleClickZoom: true,
            zoomControlPosition: 'bottomleft',
            zoomControl: true
        },
        markers: {},
        paths: {},
        events: {
            map: {
                enable: ['zoomstart', 'zoomend', 'dragstart', 'dragend', 'click', 'moveend', 'movestart', 'load'],
                disable: ['dblclick', 'mousemove'],
                logic: 'emit',
            },
            markers: {
                enable: ['click', 'contextmenu'],
                logic: 'emit',
            }
        },
        layers: {
            baselayers: {
                osm: {
                    name: 'OpenStreetMap',
                    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
                    type: 'xyz'
                },
            },
            overlays: {
                bus: {
                    name: 'bus layer',
                    type: 'markercluster',
                    visible: true,
                    layerOptions: {
                        attribution: 'Open Street Map',
                        continuousWorld: true
                    }
                }
                ,
                stop: {
                    name: 'stop layer',
                    type: 'group',
                    visible: true
                },
                depot: {
                    name: 'depot layer',
                    type: 'group',
                    visible: true
                }
            }
        },
        preferCanvas: true
    };

    $scope.map.center = Constants.DefaultBound;

    $scope.$on('$viewContentLoaded', function (event) {
        // code that will be executed ... 
        // every time this view is loaded
        console.log('within viewContentLoaded');
        $timeout(function () {
            //InitialVehicleData();
            //refreshVehicleData();
            refreshHighlightData();
        }, 100);

    });

    $scope.$on('leafletDirectiveMap.map.load', function (event, args) {
        console.log('within map load');
       
        //This section is for over comming initial bound set issue
        leafletData.getMap().then(function (map) {
           
            var trueBounds = map.getBounds();
            var trueNE = trueBounds.getNorthEast();
            var trueSW = trueBounds.getSouthWest();

            map.bounds = {
                northEast: {
                    lat: trueNE.lat,
                    lng: trueNE.lng
                },
                southWest: {
                    lat: trueSW.lat,
                    lng: trueSW.lng
                }
            };

        });
       
    });

    $scope.$on('leafletDirectiveMap.map.dragend', function (event, args) {
        console.log('within drag end');
        $timeout(function () {
            $scope.newMapCenter = JSON.parse(JSON.stringify($scope.map.center));
            var dist = MiscServices.distanceBwPoints($scope.newMapCenter.lat, $scope.newMapCenter.lng, $scope.oldMapCenter.lat, $scope.oldMapCenter.lng, 'MT');
            console.log(dist);
            if (dist > 2000) {
                console.log('forcing vehicle refresh');
                refreshVehicleData();
            }
        }, 500);
        $scope.pannedOrZoomed = true;
    });

    $scope.$on('leafletDirectiveMap.map.zoomstart', function (event, args) {
        console.log('within zoom start');
        $scope.oldMapCenter = JSON.parse(JSON.stringify($scope.map.center));
    });

    $scope.$on('leafletDirectiveMap.map.zoomend', function (event, args) {
        console.log('within zoom end', $scope.map.center);
        $timeout(function () {
            $scope.newMapCenter = JSON.parse(JSON.stringify($scope.map.center));
            var dist = MiscServices.distanceBwPoints($scope.newMapCenter.lat, $scope.newMapCenter.lng, $scope.oldMapCenter.lat, $scope.oldMapCenter.lng, 'MT');
            console.log('zoomend', dist);
            if (dist > -1) {
                console.log('forcing vehicle refresh');

                if (threadVar !== null || typeof threadVar !== 'undefined')
                    clearInterval(threadVar);

                refreshVehicleData();
                threadVar = setInterval(refreshVehicleData, 1000 * getRefreshInterval());
            }
        }, 500);
        $scope.pannedOrZoomed = true;
    });

    $scope.$on('leafletDirectiveMap.map.dragstart', function (event, args) {
        console.log('within drag start');
        $scope.oldMapCenter = JSON.parse(JSON.stringify($scope.map.center));
    });

    $scope.$on('leafletDirectiveMap.map.click', function (event, args) {
        if (!$scope.singleRouteTracking) {
            $scope.map.paths = {};
            
            $scope.individualPathSet = false;
            $scope.lastDrawPath = "";

            if ($scope.map.layers.overlays.stop) {
                removeStoppages();
                $scope.stoppages = [];
            }

            $scope.lastDrawStopRoute = "";
        }
      
        $scope.showside = false;
        $scope.menudown = false;

       

        if ($scope.selecetdVehicleRegNo !== null && $scope.selecetdVehicleRegNo !== "") {
            setDeselecetdeBusMarker($scope.selecetdVehicleRegNo);
        }

        $scope.selecetdVehicleRegNo = "";
        $scope.selectedRouteCode = '';
        $scope.lineTrackerOn = false;
        $scope.selectedVehicleETA = null;
       
    });

    $scope.$on('leafletDirectiveMarker.map.click', function (event, args) {

        console.log('args.model', args.model);
        if ($scope.selecetdVehicleRegNo == args.modelName) {
            return;
        }

        if (args.model.label == null) {
            return;
        }

        if (args.model.label.options.data.routeCode == null || typeof (args.model.label.options.data.routeCode) == "undefined") {
            return;
        }

        if ($scope.selecetdVehicleRegNo !== null && $scope.selecetdVehicleRegNo !== "") {
            $timeout(function () {
                setDeselecetdeBusMarker($scope.selecetdVehicleRegNo);
            }, 0);
        }

        $timeout(function () {
            $scope.selecetdVehicleRegNo = args.modelName;

            setSelecetdeBusMarker($scope.selecetdVehicleRegNo);
        }, 100);

        if ($scope.selectedRouteCode !== args.model.label.options.data.routeCode) {

            //$scope.drawPath({ routeCode: args.model.label.options.data.routeCode, tripCode: args.model.label.options.data.tripNo });
            $scope.drawPath({ routeCode: args.model.label.options.data.routeCode });
            $scope.individualPathSet = true;

            if ($scope.lastDrawPath !== args.model.label.options.data.routeCode) {
                $scope.stoppages = [];
                removeStoppages();

                $timeout(function () {
                    $scope.drawStopsmarker({ routeCode: args.model.label.options.data.routeCode, tripCode: args.model.label.options.data.tripNo });
                }, 200);
            }
           
        }
       
        //clear side data display
        $scope.sidedispData = {
            vehicleNo: "",
            routeCode: "",
            source: "",
            destination: "",
            latitude: "",
            longitude: "",
            location: "",
            eventTime: "",
            depot: "",
            division: "",
            driverName: "",
            driverPhone: "",
            conductorName: "",
            conductorPhone: "",
            vehicleMake: "",
            vehicleType: "",
            tripNo: "",
            casualContract: false
        };
        setSideDisplayData(args.model.label.options.data.vehicleNo);
        $scope.showside = true;
        $scope.selectedRouteCode = args.model.label.options.data.routeCode;
    });

    function refreshHighlightData() {
        MonitoringService.getMonitoringHighlight().then(
            function (response) {
                 console.log("API FULL RESPONSE:", response);
                 console.log("DATA ARRAY:", response.data.data);
                var _data = response.data.data;
                for (var i = 0; i < _data.length; i++) {
                    if (_data[i].summaryGroup == "SUMMARY_MONITORING") {
                        switch (_data[i].summaryKey) {
                            case "TOTAL_VEHICLE_COUNT":
                                $scope.highlight.totalVehicleCount = _data[i].summaryValue;
                                break;
                            case "LIVE_VEHICLE_COUNT":
                                $scope.highlight.liveVehicleCount = _data[i].summaryValue;
                                break;
                            case "TOTAL_ACTIVE_VEHICLE_COUNT":
                                $scope.highlight.activeVehicleCount = _data[i].summaryValue;
                                break;
                        }
                    }
                }
            },
            function (err) {

            }
        );
    }

    function removeStoppages() {

        //remove layer
        leafletData.getMarkers().then(function (markers) {
            leafletData.getMap().then(function (map) {
                for (var k in markers) {
                    if (angular.isDefined(markers[k].options.label) && markers[k].options.label.options.data.type == 'stop') {
                        map.removeLayer(markers[k]);
                    }
                }
            });

        });

        delete $scope.map.layers.overlays.stop;

        //remove orphand stop markers.
        var _mapMarkers = {};
        Object.keys(mapMarkers).forEach(function (key, idx) {
            //console.log(key, mapMarkers[key]);
            if (mapMarkers[key].label != null && mapMarkers[key].label.options != null && mapMarkers[key].label.options.data != null && mapMarkers[key].label.options.data.type != 'stop') {
                _mapMarkers[key] = mapMarkers[key];
            }
        });

        $timeout(function () {
            mapMarkers = _mapMarkers;
            $scope.map.markers = mapMarkers;
        }, 0);

    }

    function setSideDisplayData(vehicleRegnNo) {
        var vehicleMarker = $scope.map.markers[vehicleRegnNo];

        if (angular.isUndefined(vehicleMarker)) return;
        console.log('vehicleMarker', vehicleMarker);
        
        $scope.sidedispData.vehicleNo = vehicleMarker.label.options.data.vehicleNo;
        $scope.sidedispData.latitude = vehicleMarker.lat;
        $scope.sidedispData.longitude = vehicleMarker.lng;
        $scope.sidedispData.tripNo = vehicleMarker.label.options.data.tripNo;

        //getVehicleStatusByRegNo
        MonitoringService.getVehicleStatusByRegNo({ vehicleNos: [vehicleMarker.label.options.data.vehicleNo] }).then(
           function (response) {
               if (response.data.data !== null && angular.isDefined(response.data.data) && angular.isArray(response.data.data)) {

                   if (response.data.data.length > 0) {
                       
                       //$scope.sidedispData.location = response.data.data[0].eventLocation;
                       $scope.sidedispData.eventTime = response.data.data[0].lastTime;
                       $scope.sidedispData.depot = response.data.data[0].depotName;
                       $scope.sidedispData.division = response.data.data[0].divisionName;
                       $scope.sidedispData.driverName = response.data.data[0].driverName;
                       $scope.sidedispData.driverPhone = response.data.data[0].driverPhone;
                       $scope.sidedispData.conductorName = response.data.data[0].conductorName;
                       $scope.sidedispData.conductorPhone = response.data.data[0].conductorPhone;
                       $scope.sidedispData.casualContract = response.data.data[0].casualContract;
                       $scope.sidedispData.vehicleMake = response.data.data[0].vehicleMake;
                       $scope.sidedispData.routeCode = response.data.data[0].routeCode;
                       $scope.sidedispData.vehicleType = response.data.data[0].vehicleType;
                       $scope.sidedispData.routeCode = response.data.data[0].routeName;
                       $scope.sidedispData.source = response.data.data[0].fromStop;
                       $scope.sidedispData.destination = response.data.data[0].tillStop;
                       $scope.sidedispData.nextStop = response.data.data[0].nextStop;

                    //    if (!angular.isDefined(response.data.data[0].eventLocation)) {
                    //         //getVehicleAddress
                    //         MonitoringService.callingNomitatimfromGIS(vehicleMarker.lat,vehicleMarker.lng).then(
                    //             function (response) {
                    //                 $scope.sidedispData.location = response.data.display_name;
                    //             },
                    //             function (err) {
                    //                 console.log(err);
                    //             }
                    //         );
                    //    } else
                        $scope.sidedispData.location = response.data.data[0].lastLocation.address;
                        $scope.scheduleData.tripNo = response.data.data[0].tripNo;
                        $scope.scheduleData.route = response.data.data[0].routeName;
                        $scope.scheduleData.sta = response.data.data[0].sta;
                        $scope.scheduleData.std = response.data.data[0].std;
                   }
                  
                  
               } 
           },
           function (err) {
               console.log(err);
           }
       );

        MonitoringService.getVehicleETA({ vehicleNo: vehicleMarker.label.options.data.vehicleNo }).then(
            function (response) {
                if (response.data.status !== "FAILURE" && response.data.data !== null && angular.isDefined(response.data.data)) {

                    $scope.selectedVehicleETA = response.data.data;
                    if ($scope.lineTrackerOn) 
                        drawVehicleETA($scope.selectedVehicleETA);

                    $scope.sidedispData.percentRouteCovered = response.data.data.percentRouteCovered;
                    //$scope.sidedispData.source = response.data.data.stopTimes[0].stop.stopName;
                    //$scope.sidedispData.destination = response.data.data.stopTimes[response.data.data.stopTimes.length - 1].stop.stopName;
                    for (var i = 0; i < response.data.data.stopTimes.length; i++) {
                        var obj = response.data.data.stopTimes[i];
                        if (obj.stopCrossed === false) {
                            $scope.sidedispData.nextStop = obj.stop.stopName;
                            $scope.sidedispData.nextStopETA = getTimeReadable(obj.timeToReachInSec);

                            if (i != 0) {
                                $scope.sidedispData.lastStop = response.data.data.stopTimes[i - 1].stop.stopName;
                            } else {
                                $scope.sidedispData.lastStop = 'None';
                            }
                            break;
                        }
                    }
                } else {
                    var outOfPathMsg = 'NA';
                    $scope.sidedispData.percentRouteCovered = outOfPathMsg;
                    $scope.sidedispData.nextStop = outOfPathMsg;
                    $scope.sidedispData.nextStopETA = response.data.message;

                    $scope.selectedVehicleETA = null;
                    if ($scope.lineTrackerOn) $scope.lineTrackerOn = false;
                }
            },
            function (err) {
                console.log(err);
            }
        );

        MonitoringService.getCurrentTrip({ vehicleNos: [vehicleMarker.label.options.data.vehicleNo] }).then(
          function (response) {
              if (response.data.data !== null && angular.isArray(response.data.data) && response.data.data.length > 0) {
                  //console.log('current trip', response.data);

                  $scope.scheduleData.tripNo = response.data.data[0].tripNo;
                  $scope.scheduleData.route = response.data.data[0].routeName;
                  $scope.scheduleData.sta = response.data.data[0].sta;
                  $scope.scheduleData.std = response.data.data[0].std;
              }
              else {
                  $scope.scheduleData.tripNo = "";
                  $scope.scheduleData.route = "";
                  $scope.scheduleData.sta = "";
                  $scope.scheduleData.std = "";
              }
          },
          function (err) {
              console.log(err);
          }
      );

        if (vehicleMarker.label.options.data.routeCode !== "NA") {

            MonitoringService.getMatchingRoutes(vehicleMarker.label.options.data.routeCode).then(
           function (response) {
               if (response.data.status !== "FAILURE" && response.data.data !== null && angular.isArray(response.data.data) && response.data.data.length > 0) {

                   var routeObjArr = $filter('filter')(response.data.data, { routeShortName: vehicleMarker.label.options.data.routeCode }, isEqual);

                   if (angular.isArray(routeObjArr) && routeObjArr.length > 0) {
                       var routeObj = routeObjArr[0];

                       if (routeObj !== null && routeObj.routeLongName !== null) {

                           $scope.sidedispData.routeCode = routeObj.routeLongName;
                           $scope.sidedispData.source = routeObj.fromStop;
                           $scope.sidedispData.destination = routeObj.tillStop;

                       }
                   }

               }
           },
           function (err) {
               console.log(err);
           }
       );
        } else {

            $scope.sidedispData.routeCode = "No Route Assigned";
            $scope.sidedispData.source = "NA";
            $scope.sidedispData.destination = "NA";
        }
        
        if ($localStorage.vehicleMetaData.vehicleRegNo != vehicleMarker.label.options.data.vehicleNo) {

            var vPayLoad = { "pageNo": 0, "pageSize": "1", "startDate": null, "endDate": null, "sortFields": [{ "fieldName": "vehicleRegNo", "sortOrder": "ASC" }], "searchFields": [{ "fieldName": "vehicleRegNo", "searchStr": vehicleMarker.label.options.data.vehicleNo }] };

            $http({ method: 'POST', url: Constants.BASE_API_URL + '/app/vehicle/master.json', data: vPayLoad }).then(function (response) {
                
                if (response.data != null && angular.isArray(response.data.data) && response.data.data.length > 0) {
                    $localStorage.vehicleMetaData = response.data.data[0];
                }

                $scope.sidedispData.vehicleMake = $localStorage.vehicleMetaData.vehicleMake;
                $scope.sidedispData.vehicleType = $localStorage.vehicleMetaData.vehicleType;


            }, function (err) {
                console.log(err);
            });

        } else {

            $scope.sidedispData.vehicleMake = $localStorage.vehicleMetaData.vehicleMake;
            $scope.sidedispData.vehicleType = $localStorage.vehicleMetaData.vehicleType;
        }
       
    }
    
    function getTimeReadable(timeInSec) {
    	var timeStr = '';
    	if (timeInSec > 3600)
    		timeStr += Math.round(timeInSec / 3600) + 'hr';
    	if ((timeInSec % 3600) > 60)
    		timeStr += ' ' + Math.round((timeInSec % 3600) / 60) + 'm';
    	if (timeInSec < 3600)
    		timeStr += ' ' + Math.round(timeInSec % 60) + 's';
    	
    	return timeStr.trim();
    }

    $scope.$on('leafletDirectiveMarker.map.contextmenu', function (event, args) {
        console.log('within marker long press');
    });


    //GetAllDivisions();

    if (threadVar !== null || typeof threadVar !== 'undefined')
        clearInterval(threadVar);

    threadVar = setInterval(refreshVehicleData, 1000 * getRefreshInterval());

    $scope.hightlightThreadVar = setInterval(refreshHighlightData, 1000 * 30);

    function refreshVehicleData() {

        var payload = {
            //"agencyNames": getSelectedAgency(),
            //"depotNames": getSelectedDepots(),
            "routeCodes": MiscServices.getSelectedValues(self.selectedRoutes, "routeShortName"),
            "vehicleNos": MiscServices.getSelectedValues(self.selectedRegnNos, "vehicleRegNo"),
            //"dataSources": getSelectedVTU(),
            "pointNW": {
                "latitude": $scope.map.bounds.northEast.lat,
                "longitude": $scope.map.bounds.southWest.lng
            },
            "pointSE": {
                "latitude": $scope.map.bounds.southWest.lat,
                "longitude": $scope.map.bounds.northEast.lng
            },
            "vehicleTypes": self.selectedVehicleType == null ? [] : self.selectedVehicleType, //["BUS"],
            "divisionCodes": MiscServices.getSelectedValues(self.selectedDivision, "divisionCode"),
            "depotNames": MiscServices.getSelectedValues(self.selectedDepot, "depotCode"),
            "zoomLevel": $scope.map.center.zoom,
            "scheduled": $scope.onlyScheduled
        };

        //for single vehicle tracking, vehicle should be center of the map
        $scope.singleRouteTracking = (payload.routeCodes.length == 1 ? true : false);
        if ($scope.singleRouteTracking && !$scope.individualPathSet) {
            $scope.drawPath({ routeCode: payload.routeCodes[0] });

            $timeout(function () {
                $scope.drawStopsmarker({ routeCode: payload.routeCodes[0] });
            }, 100);
        }

        //for single route tracking, path must be plotted on map
        $scope.singleVehicleTracking = (payload.vehicleNos.length == 1 ? true : false);
        if ($scope.singleVehicleTracking) {
            delete payload.pointNW;
            delete payload.pointSE;
        }

        payload.requestId = getUniqueId();
        $scope.lastRequestId = payload.requestId;

        console.log('Vehicle tracking payload', payload);

        MonitoringService.getVehicleStatusByFilter(payload).then(
            function (response) {
                
                if ($scope.lastRequestId != response.data.requestId) return;

                if ($scope.onlyOutOfPath === true) {
                    $scope.vehicles = $scope.removeInPathVehicles(response.data.data);
                } else {
                    $scope.vehicles = response.data.data;
                }
                drawVehiclesWithinBoundary($scope.vehicles, !$scope.isCustomBoundSet);

                refreshDLData();

                //set map center for single vehicle tracking.
                if ($scope.singleVehicleTracking) {
                    if ($scope.vehicles != null && $scope.vehicles.length > 0) {
                        var item = $scope.vehicles[0];

                        var boundArr = getMapBoundaries($scope.map.bounds);
                        //determine whether current position within boundary or not. If out side of boundary then set center.
                        var inSide = isPointInsidePolygon(item.lat, item.lng, boundArr);

                        if (!inSide) {
                            if (item.lat !== null && item.lng !== null) {
                                $scope.map.center = { lat: item.lat, lng: item.lng, zoom: $scope.map.center.zoom };
                            }
                        } else {
                            if (!$scope.singleTrackingInitPosSet) {
                                $scope.map.center = { lat: item.lat, lng: item.lng, zoom: $scope.map.center.zoom };
                                $scope.singleTrackingInitPosSet = true;
                            }
                        }

                    }

                } else {
                    $scope.singleTrackingInitPosSet = false;
                }
            },
            function (err) {

            }
        );
        
    }

    function InitialVehicleData() {

        var payload = {
            "pointNW": {
                "latitude": 24.528890407573655,
                "longitude": 56.461218046875025
            },
            "pointSE": {
                "latitude": 12.55644710743007,
                "longitude": 86.47586648437502
            },
            "vehicleTypes": self.selectedVehicleType == null ? [] : self.selectedVehicleType, //["BUS"],
            "zoomLevel": $scope.map.center.zoom,
            "scheduled": $scope.onlyScheduled
        };

        console.log('Initial Vehicle tracking payload', payload);

        MonitoringService.getVehicleStatusByFilter(payload).then(
            function (response) {
                //console.log(response.data.data);
                $scope.vehicles = response.data.data;
                drawVehiclesWithinBoundary($scope.vehicles, true);
                
            },
            function (err) {
            }
        );

    }

    $scope.removeInPathVehicles = function (vehicleList) {
        var returnList = [];
        for (var i = 0; i < vehicleList.length; i++) {
            if (vehicleList[i].outOfPath === true) {
                returnList.push(vehicleList[i]);
            }

        }
        return returnList;
    }


    function drawVehiclesWithinBoundary(obj, isCustomBound) {
        var selectedVehicleRouteChanged = false;
        var newRouteCode = "";
        var newTripCode = "";
        mapMarkers = {};

        if (obj != null && obj.length > 0) {
            var crowdStatus = "NA";
            var vehicleType = "BUS";
            var className = "bus_n";
            var useExistingMarker = false;
            var existingMarkerCount = 0;
            var newMarkerCount = 0;
            angular.forEach(obj, function (item, index) {

                if ($scope.selecetdVehicleRegNo != null) {
                    if ($scope.selecetdVehicleRegNo === item.vn) {
                        if ($scope.selectedRouteCode !== item.rc) {
                            selectedVehicleRouteChanged = true;
                            newRouteCode = item.rc;
                            newTripCode = item.tr;
                        }
                    }
                }

                //vehicleType = (item.vehicleType !== null ? item.vehicleType.toUpperCase() : '');
                if (item.lat !== null && item.lng !== null) {
                    if (item.crowd != null) {                       
			            switch (item.crowd.toUpperCase()) {
			            case "H":
				            crowdStatus = 'High';
				            break;
			            case "M":
				            crowdStatus = 'Medium';
				            break;
			            case "L":
				            crowdStatus = 'Low';
				            break;
			            default:
				            item.crowd = 'N';
				            crowdStatus = 'NA';
				            break;
			            }
                    } else {
                    	item.crowd = 'N';
                    }

		            className = (vehicleType + '_' + item.crowd).toLowerCase();
		    
                    if ($scope.showOutOfPath === true && item.outOfPath === true)
                    	className = 'pulsating_' + className;
                    
                    var key = item.vn;
                    

                    var _data = angular.copy(item);
                    //_data.agencyName = item.vehicleAgency;
                    //_data.depotName = item.vehicle.depotName;
                    _data.vehicleType = item.vt;
                    _data.routeCode = (angular.isDefined(item.rc) ? item.rc : 'NA');
                    _data.vehicleNo = item.vn;
                    //_data.crowdStatus = crowdStatus;
                    //_data.lastTime = item.lastTime;
                    //_data.location = item.eventLocation;
                    //_data.depot = item.depotName;
                    //_data.division = item.divisionName;
                    //_data.driverName = item.driverName;
                    //_data.driverPhone = item.driverPhone;
                    //_data.conductorName = item.conductorName;
                    //_data.conductorPhone = item.conductorPhone;
                    _data.tripNo = angular.isDefined(item.tr) ? item.tr : "";

                    //var _html = "<div>" + (item.routeCode == null ? "NA" : (item.routeCode.indexOf(':') > 0 ? item.routeCode.split(':')[0] : item.routeCode)) + "</div>";
                    var _html = "<div>" + (item.vn == null ? "NA" : (item.vn.length > 4 ? item.vn.substr(item.vn.length - 4) : item.vn)) + "</div>";

                    //if lat, lng, route not changed then use existing object otherwise create new object.

                    var existingMarker = $scope.map.markers[key];

                    if (existingMarker != null && existingMarker.label != null && existingMarker.label.options != null && existingMarker.label.options.data != null) {

                        if (existingMarker.label.options.data.vehicleNo == item.vn && existingMarker.label.options.data.routeCode == _data.routeCode && existingMarker.label.options.data.tripNo == _data.tripNo) {
                            useExistingMarker = true;
                            existingMarker.lat = item.lat;
                            existingMarker.lng = item.lng;

                        }
                        else {
                            useExistingMarker = false;
                        }
                    }
                    else {
                        useExistingMarker = false;
                    }

                    if (useExistingMarker) {

                        mapMarkers[key] = existingMarker;
                        //$scope.map.markers[key].lat = existingMarker.lat;
                        //$scope.map.markers[key].lng = existingMarker.lng;
                        existingMarkerCount++;

                    } else {

                        var val = MiscServices.createBusMarker(_data, item.lat, item.lng, busIconSize, false, '', _html);

                        if ($scope.isClustered) {
                            $timeout(function () {
                                val.layer = 'bus'; //for clustering
                            }, 0)
                        }

                        mapMarkers[key] = val;
                        //$scope.map.markers[key] = val;
                        newMarkerCount++;

                    }
                    
                }

            });

            console.log('existingMarkerCount', existingMarkerCount);
            console.log('newMarkerCount', newMarkerCount);

        }

        $timeout(function () {
            mapMarkers = getStoppageMarkers(mapMarkers);
        }, 0);

        if ($scope.testMode) {

            $timeout(function () {
                mapMarkers = getLinkStartEndMarkers(mapMarkers);
            }, 0);

        }

        $timeout(function () {
            $scope.map.markers = mapMarkers;
        }, 0);

        if (self.selectedStop != null && $scope.selectedStopMarker != null && typeof ($scope.selectedStopMarker) != 'undefined')
            mapMarkers['selectedStop'] = $scope.selectedStopMarker;

        if (isCustomBound) {
            var locations = [];
            if (angular.isDefined(obj) && obj.length > 0) {
                angular.forEach(obj, function (item, index) {
                    if (item.lat != null && item.lng != null)
                        this.push({"pointLat": item.lat, "pointLng": item.lng});
                }, locations);

                var size = {x: 0, y: 0};
                leafletData.getMap().then(function (map) {
                    size = map.getSize();
                    var customBound = getCustomBound(locations, size.x, size.y);
                   
                    $timeout(function () {
                        $scope.map.center = customBound;
                    }, 100);
                    map.invalidateSize();
                  
                    $scope.isCustomBoundSet = true;
                });

            }
        }

        $timeout(function () {

            if ($scope.selecetdVehicleRegNo != null && $scope.selecetdVehicleRegNo != "") {
                setSideDisplayData($scope.selecetdVehicleRegNo);

                setSelecetdeBusMarker($scope.selecetdVehicleRegNo);
            }

        }, 0);

        $timeout(function () {
            if (selectedVehicleRouteChanged) {
                redrawNewRoute(newRouteCode, newTripCode);
            }
        }, 0);

    };

    function redrawNewRoute(newRouteCode, newTripCode) {

        if ($scope.selectedRouteCode !== newRouteCode && !$scope.singleRouteTracking) {

            //$scope.drawPath({ routeCode: newRouteCode, tripCode: newTripCode });
            $scope.drawPath({ routeCode: newRouteCode });
            $scope.individualPathSet = true;

            $scope.stoppages = [];
            removeStoppages();

            $timeout(function () {
                $scope.drawStopsmarker({ routeCode: newRouteCode, tripCode: newTripCode });
            }, 100);
        }


        //clear side data display
        $scope.sidedispData = {
            vehicleNo: "", routeCode: "", source: "", destination: "", latitude: "", longitude: "", location: "", eventTime: "",
            depot: "", division: "", driverName: "", driverPhone: "", conductorName: "", conductorPhone: "", vehicleMake: "", vehicleType: ""
        };
        setSideDisplayData($scope.selecetdVehicleRegNo);
        $scope.showside = true;
        $scope.selectedRouteCode = newRouteCode;
    }

    function setSelecetdeBusMarker(vehicaleNo) {
        var marker = $scope.map.markers[vehicaleNo];

        if (marker != null && angular.isDefined(marker.label) && angular.isDefined(marker.label.options) && angular.isDefined(marker.label.options.data)) {

            var data = angular.copy(marker.label.options.data);

            ////var _html = "<div>" + (data.routeCode == null ? "NA" : (data.routeCode.indexOf(':') > 0 ? data.routeCode.split(':')[0] : data.routeCode)) + "</div>";
            var _html = "<div>" + (data.vehicleNo == null ? "NA" : (data.vehicleNo.length > 4 ? data.vehicleNo.substr(data.vehicleNo.length - 4) : data.vehicleNo)) + "</div>";

            //var newVal = MiscServices.createBusMarker(data, marker.lat, marker.lng, busIconSize, true, '', _html);

            //$timeout(function () {
            //    $scope.map.markers[vehicaleNo] = newVal;
            //}, 0);

            marker.icon = {
                type: 'div',
                className: 'bus_s',
                iconSize: [busIconSize, busIconSize],
                popupAnchor: [0, -10],
                iconAnchor: [busIconSize / 2, busIconSize / 2],
                html: (_html != '' ? _html : '')
            }

        }
        
    }

    function setDeselecetdeBusMarker(vehicaleNo) {
        var marker = $scope.map.markers[vehicaleNo];

        if (marker != null && marker.label != null && marker.label.options != null && marker.label.options.data != null) {

            var data = angular.copy(marker.label.options.data);

            ////var _html = "<div>" + (data.routeCode == null ? "NA" : (data.routeCode.indexOf(':') > 0 ? data.routeCode.split(':')[0] : data.routeCode)) + "</div>";
            var _html = "<div>" + (data.vehicleNo == null ? "NA" : (data.vehicleNo.length > 4 ? data.vehicleNo.substr(data.vehicleNo.length - 4) : data.vehicleNo)) + "</div>";

            var newVal = MiscServices.createBusMarker(data, marker.lat, marker.lng, busIconSize, false, '', _html);
           
            $timeout(function () {
                $scope.map.markers[vehicaleNo] = newVal;
            }, 0);

            //marker.icon = {
            //        type: 'div',
            //        className: 'bus_n',
            //        iconSize: [busIconSize, busIconSize],
            //        popupAnchor: [0, -10],
            //        iconAnchor: [busIconSize / 2, busIconSize / 2],
            //        html: (_html != '' ? _html : '')
            //}

        }
    }
    
    
    function GetRoutesByDepot(depot) {
        MonitoringService.getRoutes(depot)
            .then(function (response) {
                console.log('within getroutes');
                //console.log(response.data.data);
                $localStorage.depotwiseRoutes = response.data.data;
            }, function (err) {
                console.log(err);
            });
    }
    


    $scope.getMatchesDepots = function (depotSearchText) {
        //var search = searchText.toUpperCase();
        var arr1 = $filter('filter')($localStorage.depots, {depotName: depotSearchText});
        return arr1;
    }

    $scope.onDepotSelected = function (item) {
        //var search = searchText.toUpperCase();
        console.log('within onDepotSelected');
        if (typeof item !== 'undefined') {
            $scope.selectedDepot = item;
            GetRoutesByDepot($scope.selectedDepot.depotName);
            $scope.isCustomBoundSet = false;
            if (threadVar !== null || typeof threadVar !== 'undefined')
                clearInterval(threadVar);

            refreshVehicleData();
            threadVar = setInterval(refreshVehicleData, 1000 * getRefreshInterval());
        }
    }

    $scope.getMatchesVehicleNos = function (RegnSearchText) {
        //var search = searchText.toUpperCase();
        var arr1 = $filter('filter')($localStorage.vehicleNos, {vehicleRegNo: RegnSearchText});
        return arr1;
    }

    $scope.onRouteSelected = function (item) {
        //var search = searchText.toUpperCase();
        console.log(item);
        if (typeof item !== 'undefined') {
            $scope.selectedRoute = item;
            $scope.isCustomBoundSet = false;
            if (threadVar !== null || typeof threadVar !== 'undefined')
                clearInterval(threadVar);

            refreshVehicleData();
            threadVar = setInterval(refreshVehicleData, 1000 * getRefreshInterval());
        }
        $scope.pannedOrZoomed = false;
        $scope.drawPath({routeCode: item.routeShortName});
    }

    $scope.drawPath = function (routeCode) {
        if (routeCode == null || routeCode == 'NA' || angular.isUndefined(routeCode)) return;

        if ($scope.lastDrawPath == routeCode.routeCode) return;

        MonitoringService.getPathByRoute(routeCode).then(
            function (response) {
                $scope.lastDrawPath = routeCode.routeCode;
                // var path = $scope.cleanPath(response.data.data);
                // $scope.map.paths = {p1: {color: '#008000', weight: 5, latlngs: path}};
                var pathAndBound = $scope.cleanColorPath(response.data.data);

                //setting map paths
                var pathsObj = {};
                for (var i=0; i<pathAndBound.routePath.length; i++) {
                    pathsObj["p" + (i+1)] = pathAndBound.routePath[i];
                }
                $scope.map.paths = pathsObj;

                //setting map bounds now if user has not panned or zoomed
                if (!$scope.pannedOrZoomed) {
                    var bounds = leafletBoundsHelpers.createBoundsFromArray(pathAndBound.routeBound);
                    $scope.map.bounds = bounds;
                }
            },
            function (error) {
                console.log(error);
            }
        );
    }

    $scope.cleanPath = function (dirtyPathArray) {
        var returnArray = [];
        if (angular.isDefined(dirtyPathArray) && angular.isArray(dirtyPathArray) && dirtyPathArray.length > 0) {

            for (var i = 0; i < dirtyPathArray.length; i++) {
                var tempObj = { lat: dirtyPathArray[i].pointLat, lng: dirtyPathArray[i].pointLng }
                returnArray.push(tempObj);
            }
        }
       
        return returnArray;
    }

    $scope.cleanColorPath = function (dirtyPathArray) {
        var minlat = 90, maxlat = -90, minlng = 180, maxlng = -180;

        if (angular.isDefined(dirtyPathArray) && angular.isArray(dirtyPathArray) && dirtyPathArray.length > 0) {
            var pathPoints = [], paths = [];
            var prevPoint;
            var expectedLinkSequence = 0, curLinkSequence, prevLinkSequence = -1;
            for (var i = 0; i < dirtyPathArray.length; i++) {
                curLinkSequence = dirtyPathArray[i].linkSequence;
                var point = { lat: dirtyPathArray[i].pointLat, lng: dirtyPathArray[i].pointLng }
                if (dirtyPathArray[i].pointLat < minlat)
                    minlat = dirtyPathArray[i].pointLat;
                if (dirtyPathArray[i].pointLat > maxlat)
                    maxlat = dirtyPathArray[i].pointLat;
                if (dirtyPathArray[i].pointLng < minlng)
                    minlng = dirtyPathArray[i].pointLng;
                if (dirtyPathArray[i].pointLng > maxlng)
                    maxlng = dirtyPathArray[i].pointLng;

                if (prevLinkSequence < 0)
                    expectedLinkSequence = curLinkSequence;

                if (prevLinkSequence >= 0 && curLinkSequence !== prevLinkSequence) {
                    if (curLinkSequence > (expectedLinkSequence + 1)) {
                        if (pathPoints.length > 0) {
                            var path = {color: '#008000', weight: 5, latlngs: pathPoints};
                            paths.push(path);
                        }
                        pathPoints = [ prevPoint, point ];
                        path = {color: '#FF0000', weight: 5, latlngs: pathPoints};
                        paths.push(path);

                        pathPoints = [];
                    }
                    expectedLinkSequence = curLinkSequence;
                }

                pathPoints.push(point);

                prevLinkSequence = curLinkSequence;
                prevPoint = point;
            }

            if (pathPoints.length > 0) {
                var path = {color: '#008000', weight: 5, latlngs: pathPoints};
                paths.push(path);
            }
        }

        var pathBound = [[maxlat, maxlng], [minlat, minlng]];
        return { routePath: paths, routeBound: pathBound };
    }
    
    $scope.drawStopsmarker = function (routeCode) {
        console.log('getting stoppages for', routeCode);

        if (routeCode == null || routeCode == 'NA' || angular.isUndefined(routeCode)) return;

        if ($scope.lastDrawPath == routeCode.routeCode && $scope.lastDrawStopRoute == routeCode.routeCode) {
            if (angular.isDefined(routeCode.tripCode)) {
                if ($scope.lastDrawTripNo == routeCode.tripCode) return;
            }
        }

        $timeout(function () {
            $scope.stoppages = [];
        }, 0);
        MonitoringService.getStopsByRoute(routeCode).then(
            function (response) {
                if (angular.isDefined(response.data.data) && response.data.data !== null && response.data.data.length > 0) {
                    $scope.lastDrawStopRoute = routeCode.routeCode;
                    $scope.lastDrawTripNo = angular.isDefined(routeCode.tripCode) ? routeCode.tripCode : "";
                    $scope.stoppages = response.data.data;
                    console.log('stoppages', $scope.stoppages);
                    getStoppageMarkers(mapMarkers);
                    $timeout(function () {
                        $scope.map.markers = mapMarkers;
                    }, 0);
                }
                
            },
            function (error) {
                console.log('Error in fetching stoppages',error);
            }
        );
    }

    function getStoppageMarkers(mapMarkers) {
        if ($scope.stoppages != null && typeof $scope.stoppages != 'undefined' && $scope.stoppages.length > 0) {
            if (!$scope.map.layers.overlays.stop) {

                $scope.map.layers.overlays.stop = {
                    name: 'stop layer',
                    type: 'group',
                    visible: true
                };
            }
            angular.forEach($scope.stoppages, function (item, index) {

                if (angular.isDefined(item.stopLat) && item.stopLat !== null && angular.isDefined(item.stopLon) && item.stopLon !== null) {

                    var key = item.stopId;
                    var stopVal = {
                        lat: item.stopLat,
                        lng: item.stopLon,
                        focus: false,
                        draggable: false,
                        layer: 'stop',
                        icon: {
                            iconUrl: 'images/stop_icon_blue.png',
                            iconSize: [18, 18],
                            iconAnchor: [14, 18],
                            popupAnchor: [-4, -16]
                        },
                        message: item.stopName,
                        label: {
                            options: {
                                data: { "type": "stop", "stopId": item.stopId }
                            }
                        }
                    };

                    mapMarkers[key] = stopVal;
                }
                
            });
        }

        return mapMarkers;
    }

    $scope.onRegnNoSelected = function (item) {
        //var search = searchText.toUpperCase();
        console.log('within onRegnNoSelected');
        if (typeof item !== 'undefined') {
            $scope.selectedRegnNo = item;
            $scope.isCustomBoundSet = false;
            if (threadVar !== null || typeof threadVar !== 'undefined')
                clearInterval(threadVar);

            refreshVehicleData();
            threadVar = setInterval(refreshVehicleData, 1000 * getRefreshInterval());

        }
        $scope.pannedOrZoomed = false;
    }

    $scope.OnTabSelected = function (val) {

        if (val === 'depot_route') {
            $scope.selectedTab = 'depot_route';
            $scope.selectedRegnNo = null;
            var regnNoInputText = angular.element(document.querySelector('#acRegnNo'));
            regnNoInputText.val('');

        } else if ('vehicle_regn') {
            $scope.selectedTab = 'vehicle_regn';
            $scope.selectedDepot = null;
            $scope.selectedRoute = null;
            GetAllRegnNos("bus");
            var depotInputText = angular.element(document.querySelector('#acDepot'));
            depotInputText.val('');
            var routeInputText = angular.element(document.querySelector('#acRoute'));
            routeInputText.val('');
        }
    }

    function GetAllRegnNos(vehicleType) {
        
        if ($localStorage.vehicleNos === null || typeof $localStorage.vehicleNos === 'undefined') {
            MonitoringService.geVehicleNos(vehicleType)
                .then(function (response) {
                    //console.log(response.data.data);
                    $localStorage.vehicleNos = response.data.data;
                   
                }, function (err) {
                    console.log(err);
                });
        } else {
            bindRegNoToDropDown();
        }
    };

    function bindRegNoToDropDown() {
        if ($localStorage.vehicleNos.length > 0) {
            $scope.allRegnNos = $localStorage.vehicleNos;
        }
    }

    $scope.$on('$destroy', function () {
        // clean up stuff
        if (threadVar !== null || typeof threadVar !== 'undefined')
            clearInterval(threadVar);

        if (angular.isDefined($scope.hightlightThreadVar))
            clearInterval($scope.hightlightThreadVar);
    });

    self.outOfPathChecked = function () {

        //$scope.isoutOfPath = !$scope.isoutOfPath;
      
        console.log('outOfPathChecked', $scope.isoutOfPath);
        $timeout(function () {
            refreshVehicleData();
        }, 500);
        console.log('checked');
    }

    self.onlyoutOfPathChecked = function () {

       // $scope.onlyOutOfPath = !$scope.onlyOutOfPath;

        console.log('onlyOutOfPath', $scope.onlyOutOfPath);
        $timeout(function () {
            refreshVehicleData();
        }, 500);
        console.log('checked');
    }

    self.enableClusterChecked = function () {

          //$scope.isClustered = !$scope.isClustered;

          console.log('enableClusterChecked', $scope.isClustered);

     
        $timeout(function () {
            $scope.map.markers = {};
        }, 0);
        
        $timeout(function () {
            refreshVehicleData();
        }, 100);
        console.log('checked');
    }

    self.onlyScheduledChecked = function () {

        //$scope.isClustered = !$scope.isClustered;

        console.log('onlyScheduledChecked', $scope.onlyScheduled);


        $timeout(function () {
            $scope.map.markers = {};
        }, 0);

        $timeout(function () {
            refreshVehicleData();
        }, 100);
        console.log('checked');
    }

    $scope.slideMenu = function () {
        $scope.showside = false;
        $scope.menudown = true;
    }

    $scope.jumpToStop = function (selected, model) {
        console.log(selected);
        if (selected.stopLat == null || selected.stopLon == null) return;
        $scope.map.center = {lat: selected.stopLat, lng: selected.stopLon, zoom: 16};
        //leafletData.getMap().then(function (map) {
        //    map.flyTo([selected.stopLat, selected.stopLon], 16);
        //});
        var val = {
            message: selected.stopName,
            title: 'title',
            lat: $scope.map.center.lat,
            lng: $scope.map.center.lng,
            focus: true,
            draggable: false,
            icon: {
                iconUrl: 'images/stoppage-marker.png',
                iconSize: [25, 35],
                iconAnchor: [Math.round(25 / 2), 35],
                popupAnchor: [-2, -26]
            }
        };
        $scope.selectedStop = val;
        $scope.map.markers.selectedStop = val;
		
        /*
		var  circle = {
			type: "circle",
			radius: 2000,
			latlngs: [$scope.map.center.lat, $scope.map.center.lng]
		};
		$scope.map.paths["circle"] = circle;
        */
    }

    //$scope.allVehicleTypes = [{"vehicleType": "bus", "ticked": false}, {"vehicleType": "tram", "ticked": false}, {"vehicleType": "ambulance", "ticked": false}];
    //GetAllRegnNos("bus");

    // $scope.onVehicleTypeSelection = function () {
    //     console.log('selectedVehicleTypes');
    //     console.log($scope.selectedVehicleTypes);

    //     for (var i = 0; i < $scope.selectedVehicleTypes.length; i++) {
    //         if (i == 0)
    //             self.allRegnNos = $filter('filter')($localStorage.vehicleNos, {vehicleDetails: $scope.selectedVehicleTypes[i].vehicleType});
    //         else
    //             self.allRegnNos.concat($filter('filter')($localStorage.vehicleNos, { vehicleDetails: $scope.selectedVehicleTypes[i].vehicleType }));
    //     }

    // }

   // self.allVTUs = [{ "dataSource": "TRIMAX", "ticked": false }, { "dataSource": "IDEATION", "ticked": false },/* { "dataSource": "RIL-VTU", "ticked": false },*/ { "dataSource": "RIL-JIOVTS", "ticked": false }, { "dataSource": "ChemitoVTU", "ticked": false }]

    self.allVTUs = [{ "dataSource": "TRIMAX", "ticked": false }, { "dataSource": "IDEATION", "ticked": false },{ "dataSource": "RILJIO-VTS", "ticked": false }, { "dataSource": "Chemito-VTU", "ticked": false }]
    function isEqual(actual, expected) {
        return angular.equals(actual, expected)
    };

   

    function getSelectedAgency() {
        var arr = [];

        if (self.selectedAgencies !== null && !angular.isUndefined(self.selectedAgencies)) {
            if (angular.isArray(self.selectedAgencies)) {

                arr = self.selectedAgencies.map(function (r) {
                    return r.agencyName;
                });

            } else {
                if (!angular.isUndefined(self.selectedAgencies.agencyName))
                    arr = [self.selectedAgencies.agencyName];
            }
        }

        return arr;
    }

    function getSelectedRoutes() {
        var arr = [];

        if (self.selectedRoutes !== null && !angular.isUndefined(self.selectedRoutes)) {
            if (angular.isArray(self.selectedRoutes)) {

                arr = self.selectedRoutes.map(function (r) {
                    return r.routeShortName;
                });

            } else {
                if (!angular.isUndefined(self.selectedRoutes.routeShortName))
                    arr = [self.selectedRoutes.routeShortName];
            }
        }

        return arr;
    }
    

    $scope.loadRoutesAsync = function (search) {
        $scope.refresingRoutes = true;
        var payload = {
            "divisionCode": (self.selectedDivision !== null ? self.selectedDivision.divisionCode : ""),
            "searchText": search
        }
        console.log('search', payload);
        MonitoringService.getRoutes(payload).then(function (response) {
            //console.log(response.data.data);
            self.allRoutes = response.data.data;
            console.log('allRoutes', self.allRoutes);
            $scope.refresingRoutes = false;
        }, function (err) {
            console.log(err);
            $scope.refresingRoutes = false;
        });
        
    }

    $scope.loadVehiclesAsync = function (search) {
        $scope.refresingVhno = true;

        MonitoringService.getMatchingVehicles(search).then(function (response) {
            self.allRegnNos = response.data.data;

            console.log('allRegnNos', self.allRegnNos);
            $scope.refresingVhno = false;

        }, function (err) {
            console.log(err);
        });
    }

    $scope.onDivisionSelecetion = function (item, model) {
        $timeout(function () {
            if (angular.isArray(self.selectedDivision) || self.selectedDivision == null) {
                refreshVehicleData();
            }
        }, 500);
    }

    $scope.onDepotSelecetion = function (item, model) {
        $timeout(function () {
            if (angular.isArray(self.selectedDepot) || self.selectedDepot == null) {
                refreshVehicleData();
            }
        }, 500);
    }

    $scope.onVehicleSelecetion = function (item, model) {
        $timeout(function () {
            if (angular.isArray(self.selectedRegnNos) || self.selectedRegnNos == null) {
                refreshVehicleData();
            }
        }, 500);
    }

    $scope.onVehicleTypeSelection = function (item, model) {
        $timeout(function () {
            if (angular.isArray(self.selectedVehicleType) || self.selectedVehicleType == null) {
                refreshVehicleData();
            }
        }, 500);
    }

    $scope.onRouteSelecetion = function (item, model) {

        $scope.map.paths = {};

        $scope.individualPathSet = false;
        $scope.lastDrawPath = "";

        if ($scope.map.layers.overlays.stop) {
            removeStoppages();
            $scope.stoppages = [];
        }

        $scope.lastDrawStopRoute = "";

        $timeout(function () {
            if (angular.isArray(self.selectedRoutes) || self.selectedRoutes  == null) {
                refreshVehicleData();
            }
        }, 500);
    }

    $scope.loadStopsAsync = function (search) {
        $scope.refresingStops = true;
        MonitoringService.getMatchingStops(search).then(function (response) {
            console.log(response.data.data);
            self.matchingStops = response.data.data;
            $scope.refresingStops = false;
        }, function (err) {
            console.log(err);
            $scope.refresingStops = false;
        });
        console.log('matchingStops', self.matchingStops);
    }

    $scope.loadDepotsAsync = function (search) {
        $scope.refresingDepot = true;
        DutyManagementService.searchDepot(search).then(function (response) {
            console.log('crew search data', response.data);
            if (response.data !== null && angular.isDefined(response.data) && response.data.length > 0) {

                $scope.depots = response.data;
            }
            $scope.refresingDepot = false;
        }, function (err) {
            console.log(err);
            $scope.refresingDepot = false;
        });
    }
    //

 
    // Initialize multiple switches
    if (Array.prototype.forEach) {
        var elems = Array.prototype.slice.call(document.querySelectorAll('.switchery'));
        elems.forEach(function (html) {
            var switchery = new Switchery(html, { color: '#4a89dc' });
            console.log("switchery",switchery);
        });
    }
    else {
        var elems = document.querySelectorAll('.switchery');
        for (var i = 0; i < elems.length; i++) {
            var switchery = new Switchery(elems[i], { color: '#4a89dc' });
        }
    }

    $scope.testingOnly = { routeCode: '', tripCode: '', linkIds: '' };
    $scope.drawLinkPath = function () {
        if (!$scope.testingOnly) return;

        console.log('test path payload', $scope.testingOnly);
        MonitoringService.getTestPath($scope.testingOnly).then(function (response) {
            console.log('test path data', response.data);

            var pathObjects = {};
            $scope.linkStartEndObjects = {};
            var responseObj = response.data.data;
            
            var colorCodes = ['#D22222', '#2E8B57', '#DC143C', '#00008B', '#8A2BE2', '#BC8F8F', '#696969'];
            var colorIndex = 0;
            var _key = responseObj[0].computedLinkId;
            var latlngs = [];
            for (var i = 0; i < responseObj.length; i++) {
                
                if (_key == responseObj[i].computedLinkId) {
                    latlngs.push({ lat: responseObj[i].pointLat, lng: responseObj[i].pointLng });
                } else {

                    pathObjects[_key] = { color: colorCodes[colorIndex], weight: 6, latlngs: angular.copy(latlngs) };

                    $scope.linkStartEndObjects[_key + '_start'] = LinkStartEndMarker(latlngs, 0, _key + '_start');
                    //$scope.linkStartEndObjects[_key + '_end'] = LinkStartEndMarker(latlngs, latlngs.length - 1, _key + '_end');
                    
                    _key = responseObj[i].computedLinkId;
                    latlngs = [];
                    latlngs.push({ lat: responseObj[i].pointLat, lng: responseObj[i].pointLng });
                    if (colorIndex == 5) colorIndex = 0
                    else colorIndex = colorIndex + 1;
                }
                
            }

            pathObjects[_key] = { color: colorCodes[colorIndex], weight: 6, latlngs: angular.copy(latlngs) };
            $scope.linkStartEndObjects[_key + '_start'] = LinkStartEndMarker(latlngs, 0, _key + '_start');
            //$scope.linkStartEndObjects[_key + '_end'] = LinkStartEndMarker(latlngs, latlngs.length - 1, _key + '_end');

            console.log('pathObjects', pathObjects);
            
            $scope.map.paths = pathObjects;

            //$scope.map.markers = linkStartEndObjects;

            var tempbounds = [[responseObj[0].pointLat, responseObj[0].pointLng], [responseObj[responseObj.length - 1].pointLat, responseObj[responseObj.length - 1].pointLng]];
            var bounds = leafletBoundsHelpers.createBoundsFromArray(tempbounds);
            $scope.map.bounds = bounds;
            
           
        }, function (err) {
            console.log(err);
        });
    }

    function LinkStartEndMarker(latlngs, pos, key) {

        var val = {
            message: key,
            title: 'title',
            lat: latlngs[pos].lat,
            lng: latlngs[pos].lng,
            focus: false,
            draggable: false,
            icon: {
                iconUrl: 'images/stop_icon_red.png',
                iconSize: [18, 18],
                iconAnchor: [Math.round(15 / 2), 20],
                popupAnchor: [-2, -20]
            }
        };
        
        return val;
    }

    function getLinkStartEndMarkers(mapMarkers) {
        if (angular.isDefined($scope.linkStartEndObjects) && $scope.linkStartEndObjects != null) {

            var keys = Object.keys($scope.linkStartEndObjects);
            for (var i = 0; i < keys.length; i++) {

                mapMarkers[keys[i]] = $scope.linkStartEndObjects[keys[i]];
            }
        }

        return mapMarkers;
    }

    //Line tracker start
    self.enableLineTrackerChecked = function () {

        clearCanvas();

        if ($scope.selectedVehicleETA != null && angular.isDefined($scope.selectedVehicleETA)) {

            drawVehicleETA($scope.selectedVehicleETA);

        } else {

            $scope.lineTrackerOn = !$scope.lineTrackerOn;

        }
        
    }
    

    function clearCanvas() {
        var canvas = document.getElementById('canvas');
        if (canvas != null)
            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }

    function drawVehicleETA(obj) {
        console.log('within draw vehicle ETA', obj);
        if (obj != null && obj.stopTimes != null && obj.stopTimes.length > 0) {

            getVehiclesOfaRoute(obj)
           

        } else {
            document.getElementById('dvAnimation').style.display = "none";
            document.getElementById('canvas').style.display = "none";
            document.getElementById('dvMessage').style.display = "block";
            document.getElementById('dvMessageTxt').innerHTML = "ETA NOT AVAILABLE";


        }
    }

    function drawlineMap(obj, sameRouteVehicles) {
        var canvas = document.getElementById('canvas');

        if (obj != null && obj.stopTimes != null && obj.stopTimes.length > 0) {

            clearCanvas();

            $timeout(function () {
                document.getElementById('dvAnimation').style.display = "none";
                document.getElementById('canvas').style.display = "block";
                document.getElementById('dvMessageTxt').innerHTML = "";
                document.getElementById('dvMessage').style.display = "none";
            }, 500);

            var COORDINATE_X = Math.floor(300 / 2.0);
            var MAX_TEXT_WIDTH = COORDINATE_X - 10;
            var VERTICAL_GAP = 30;

            canvas.height = obj.stopTimes.length * VERTICAL_GAP + VERTICAL_GAP * 2;
            canvas.width = 300; //window.screen.width;

            var canvasContext = canvas.getContext('2d');

            canvasContext.style = "red 4px solid";
            var stopCount = obj.stopTimes.length;
            var minY = 30, maxY = 0;
            angular.forEach(obj.stopTimes, function (item, i) {

                var point1 = {
                    x: COORDINATE_X,
                    y: (i + 1) * VERTICAL_GAP
                };

                var point2 = {
                    x: COORDINATE_X,
                    y: (i + 2) * VERTICAL_GAP
                };

                // Draw the gray line.
                if (i < stopCount - 1) {
                    canvasContext.beginPath();
                    canvasContext.strokeStyle = 'gray';
                    canvasContext.lineWidth = "2";
                    canvasContext.moveTo(Math.floor(point1.x), Math.floor(point1.y));
                    canvasContext.lineTo(Math.floor(point2.x), Math.floor(point2.y));
                    canvasContext.stroke();

                    if (maxY < point2.y) {
                        maxY = point2.y;
                    }
                    if (minY >= point1.y) {
                        minY = point1.y;
                    }
                }
            });

            //draw current position of the bus.
            if (angular.isArray(sameRouteVehicles) && sameRouteVehicles.length > 0) {

                for (var i = 0; i < sameRouteVehicles.length; i++) {

                    currentPos = {
                        x: COORDINATE_X,
                        y: Math.ceil(((maxY - minY) / 100) * sameRouteVehicles[i].routePercent) + minY
                    };

                    canvasContext.fillStyle = '#39bd00';
                    canvasContext.clearRect(currentPos.x - 4, currentPos.y - 4, 8, 8);
                    canvasContext.fillRect(currentPos.x - 4, currentPos.y - 4, 8, 8);
                }

            }


            var stop;
            var eta;
            angular.forEach(obj.stopTimes, function (item, i) {
                var center = {
                    x: COORDINATE_X,
                    y: (i + 1) * VERTICAL_GAP
                };


                canvasContext.beginPath();
                canvasContext.arc(center.x, center.y, 2, 0, 3 * Math.PI, false);
                if (item.stopCrossed) {

                    canvasContext.strokeStyle = 'gray';
                    canvasContext.stroke();
                    canvasContext.fillStyle = 'gray';
                    canvasContext.fill();

                } else {

                    canvasContext.strokeStyle = '#3498db';
                    canvasContext.stroke();
                    canvasContext.fillStyle = '#3498db';
                    canvasContext.fill();

                }


                eta = "";
                if (item.stopCrossed) {
                    if (item.timeWhenReached != null)
                        eta = "" + longToTime(item.timeWhenReached);
                    else
                        eta = "Reached";
                } else {
                    if (item.timeToReachInSec != null)
                        eta = $scope.secToTime(item.timeToReachInSec);
                }

                eta = eta.replace("ETA :", "");

                canvasContext.font = "medium 15pt Courier New";
                //canvasContext.lineWidth = 1;

                if (item.stopCrossed) {
                    canvasContext.fillStyle = "gray";
                    //canvasContext.strokeStyle = 'gray';
                } else {
                    canvasContext.fillStyle = "#000080";
                    //canvasContext.strokeStyle = '#0000A0';
                }

                canvasContext.textAlign = "start";
                //canvasContext.fillText(item.stop.stopName, center.x + 10, center.y + 3);
                wrapText(canvasContext, item.stop.stopName, center.x + 10, center.y + 3, MAX_TEXT_WIDTH, 15)

                //canvasContext.strokeText(item.stop.stopName, center.x + 10, center.y + 3);

                //var nameLength = eta.length;
                //nameLength = nameLength * 8;

                //if (nameLength < 50) nameLength = 50;
                //else if (nameLength > 145) {
                //     nameLength = 145;
                //}

                //var nameLengthmove = eta.length;
                //nameLengthmove = nameLengthmove * 2;
                canvasContext.textAlign = "end";
                canvasContext.fillText(eta, center.x - 10, center.y + 3);
                //canvasContext.strokeText(eta, center.x - 10, center.y + 3);

                canvasContext.stroke();
            });

        }

    }

    function vehicleBlink() {
        //draw current position of the bus.
        var canvasContext = document.getElementById('canvas').getContext('2d');
        if ($scope.percentRouteCovered > 0) {

            if (typeof $scope.vehicleColor === 'undefined')
                $scope.vehicleColor = '#39bd00';
            if ($scope.vehicleColor === '#008610')
                $scope.vehicleColor = '#39bd00';
            else if ($scope.vehicleColor === '#39bd00')
                $scope.vehicleColor = '#008610';

            canvasContext.fillStyle = $scope.vehicleColor;
            canvasContext.clearRect(currentPos.x - 4, currentPos.y - 4, 8, 8);
            canvasContext.fillRect(currentPos.x - 4, currentPos.y - 4, 8, 8);
        }
    }

    function wrapText(context, text, x, y, maxWidth, lineHeight) {
        var words = text.split(' ');
        var line = '';

        for (var n = 0; n < words.length; n++) {
            var testLine = line + words[n] + ' ';
            var metrics = context.measureText(testLine);
            var testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                context.fillText(line, x, y);
                line = words[n] + ' ';
                y += lineHeight;
            }
            else {
                line = testLine;
            }
        }
        context.fillText(line, x, y);
    };

    $scope.secToTime = function (seconds) {
        var str = "ETA :";
        if (seconds > 30 * 60) {
            var t = new Date();
            t.setSeconds(t.getSeconds() + seconds);
            str = str + longToTime(t.getTime());
            return str;
        }
        var arr = seconds.toString().toHHMM().split(':');
        if (arr.length > 1) {
            if (parseInt(arr[0]) > 0) {
                str = str + " " + parseInt(arr[0]) + " hr";
            }

            if (parseInt(arr[1]) > 0) {
                str = str + " " + parseInt(arr[1]) + " min";
            }

            //if (parseInt(arr[2]) > 0) {
            //    str = str + " " + parseInt(arr[2]) + " sec";
            //}
        }

        if (str === "ETA :") str = str + " less than 1 min";
        return str;
    }


    //Line tracker end

    function getVehiclesOfaRoute(obj) {

        var payload = {
            "routeCodes": [obj.vehicleStatus.routeCode],
            //"vehicleTypes": ["BUS"]
        };

        console.log('Vehicles of a route', payload);

        MonitoringService.getVehicleStatusByFilterDetail(payload).then(
            function (response) {
                //console.log('Vehicles of a route data:', response.data.data);
                var _response = response.data.data;
                var sameRouteVehicles = [];
                if (response.data != null && _response.length > 0) {
                    for (var i = 0; i < _response.length; i++) {

                        if (_response[i].routePercent != null && _response[i].routePercent > 0) {

                            if (_response[i].routePercent > 100) _response[i].routePercent = 100;

                            sameRouteVehicles.push({ vehicleNo: _response[i].vehicleNo, routePercent: _response[i].routePercent });

                            drawlineMap(obj, sameRouteVehicles);
                           

                        }

                    }
                }
                
            },
            function (err) {

            }
        );

    }

    function refreshDLData() {

        if ($scope.map.bounds == null) return;

        var _center = JSON.parse(JSON.stringify($scope.map.center));
        var _depotRequestId = _center.lat.toFixed(6) + "_" + _center.zoom + "_" + _center.lng.toFixed(6);
        //for testing we have kept threshold value 9. It would be 12 actually.
        if (_center.zoom < 12) {
            $scope.depotPositions = [];
            $scope.depotRequestId = null;
            return;
        }

        //depots fetching start

        var depotPayload = {
            "pointNW": {
                "latitude": $scope.map.bounds.northEast.lat,
                "longitude": $scope.map.bounds.southWest.lng
            },
            "pointSE": {
                "latitude": $scope.map.bounds.southWest.lat,
                "longitude": $scope.map.bounds.northEast.lng
            },
            "zoomLevel": $scope.map.center.zoom
        };

        if (_depotRequestId == $scope.depotRequestId) {

            drawDepotList();

        } else {

            depotPayload.requestId = _depotRequestId;

            MonitoringService.getDLList(depotPayload).then(
           function (response) {

               console.log('depots position', response.data.data);

               $scope.depotPositions = response.data.data;
               $scope.depotRequestId = response.data.requestId;

               drawDepotList();
           },
           function (error) {
               console.log('depots position error', error);
           });

        }



        function generateHtmlMessage(item) {
            var message = "<div style='width:150px;'>";

            message = message + "<div class='row'><div class='col-xs-5 text-bold'>" + "Depot: " + "</div><div class='col-xs-7'>" + item.depotName + "</div></div>";

            if (typeof (item.address) !== 'undefined' && item.address !== null) {
                message = message + "<div class='row'><div class='col-xs-3 text-bold'>" + "Address: " + "</div><div class='col-xs-9'>" + item.address + "</div></div>";
            }

            message = message + "</div>";

            return message;
        }

        function drawDepotList() {
            angular.forEach($scope.depotPositions, function (item, index) {

                if (angular.isDefined(item.depotLat) && item.depotLat !== null && angular.isDefined(item.depotLon) && item.depotLon !== null) {

                    var key = 'depot_' + item.depotId;
                    var dptVal = {
                        lat: item.depotLat,
                        lng: item.depotLon,
                        focus: false,
                        draggable: false,
                        layer: 'depot',
                        icon: {
                            iconUrl: 'images/depotIcon.png',
                            iconSize: [30, 30],
                            iconAnchor: [25, 30],
                            popupAnchor: [-8, -15]
                        },
                        message: generateHtmlMessage(item),
                        label: {
                            options: {
                                data: { "type": "depot", "depotId": item.depotId }
                            }
                        }
                    };

                    mapMarkers[key] = dptVal;
                }

            });

            $timeout(function () {
                $scope.map.markers = mapMarkers;
            }, 0);
        }

        //depot fetching end

    }

   function getRefreshInterval(){
        var intervalSeconds = 30;
        switch ($scope.map.center.zoom) {
            case 6:
            case 7:
            case 8:
                intervalSeconds = 120;
                break;
            case 9:
            case 10:
            case 11:
                intervalSeconds = 90;
                break;
            case 12:
            case 13:
            case 14:
                intervalSeconds = 60;
                break;
            case 15:
            case 16:
            case 17:
            case 18:
                intervalSeconds = Constants.VEHICLE_LOC_REFRESH_INTERVAL;
                break;
            default:
                intervalSeconds = 30;
        }

        return intervalSeconds;
   }

   // Canvas draw testing start
   //testCanvasdraw();
   //function testCanvasdraw() {

   //    var map = L.map('map').setView([59.9578, 30.2987], 10);
   //    var tiles = L.tileLayer('http://{s}.tile.osm.org/{z}/{x}/{y}.png', {
   //        attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors',
   //        preferCanvas: true
   //    }).addTo(map);
   //    var ciLayer = L.canvasIconLayer({}).addTo(map);
   //    ciLayer.addOnClickListener(function (e, data) { console.log('data', data) });
   //    ciLayer.addOnHoverListener(function (e, data) { console.log('leaflet Id', data[0].data._leaflet_id) });
   //    var icon = L.icon({
   //        iconUrl: 'images/depotIcon.png',
   //        iconSize: [20, 18],
   //        iconAnchor: [10, 9]
   //    });
   //    var markers = [];
   //    var myIcon = L.divIcon({ className: 'leaflet-div-icon' });
   //    for (var i = 0; i < 20; i++) {
   //        var marker = L.marker([58.5578 + Math.random() * 1.8, 29.0087 + Math.random() * 3.6], { icon: myIcon }).bindPopup("I Am " + i);
   //        markers.push(marker);
   //    }
   //    ciLayer.addLayers(markers);

   //    console.log('ciLayer', ciLayer);
   //    //https://github.com/eJuke/Leaflet.Canvas-Markers/blob/master/examples/index.html
   //    //https://github.com/sashakavun/leaflet-canvasicon
   //}

    // Canvas draw testing end
}

